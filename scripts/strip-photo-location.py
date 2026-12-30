"""Remove the GPS part of the EXIF data from JPEG photos, in place.

Only those bytes change: the picture, the date and the camera settings stay as they are,
and nothing is compressed again.

    python3 scripts/strip-photo-location.py [--check] [file ...]     default: every tracked JPEG
"""
import struct
import subprocess
import sys

SIZES = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8}
GPS = 0x8825


def strip(data: bytearray) -> bool:
    """Clear the GPS block of every EXIF header in the file (some hold a second picture)."""
    found = False
    at = data.find(b"Exif\0\0")
    while at >= 0:
        base = at + 6
        order = {b"II": "<", b"MM": ">"}.get(bytes(data[base : base + 2]))
        if order:
            read = lambda kind, where: struct.unpack_from(order + kind, data, where)[0]
            table = base + read("I", base + 4)
            count = read("H", table)
            for k in range(count):
                entry = table + 2 + 12 * k
                if read("H", entry) != GPS:
                    continue
                block = base + read("I", entry + 8)
                entries = read("H", block)
                for n in range(entries):
                    item = block + 2 + 12 * n
                    size = SIZES.get(read("H", item + 2), 1) * read("I", item + 4)
                    if size > 4:
                        value = base + read("I", item + 8)
                        data[value : value + size] = bytes(size)
                data[block : block + 2 + 12 * entries + 4] = bytes(2 + 12 * entries + 4)
                # Take the pointer out of the table: move up what follows it, with the link to the next table
                end = table + 2 + 12 * count + 4
                data[entry : end - 12] = data[entry + 12 : end]
                data[end - 12 : end] = bytes(12)
                struct.pack_into(order + "H", data, table, count - 1)
                found = True
                break
        at = data.find(b"Exif\0\0", at + 6)
    return found


if __name__ == "__main__":
    check = "--check" in sys.argv
    files = [name for name in sys.argv[1:] if name != "--check"]
    if not files:
        tracked = subprocess.run(["git", "ls-files", "-z"], capture_output=True, text=True, check=True).stdout
        files = [name for name in tracked.split("\0") if name.lower().endswith((".jpg", ".jpeg"))]
    located = 0
    for name in files:
        with open(name, "rb") as file:
            before = file.read()
        data = bytearray(before)
        if not strip(data):
            continue
        located += 1
        print(("has a location: " if check else "cleaned: ") + name)
        if not check:
            assert len(data) == len(before)
            with open(name, "wb") as file:
                file.write(data)
    print(f"{located} of {len(files)} files")
    sys.exit(1 if check and located else 0)
