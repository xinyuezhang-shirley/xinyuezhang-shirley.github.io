import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";
import { Folder } from "@/work/folder/Folder";
import { FolderPhone } from "@/work/folder/FolderPhone";
import "@/work/folder/folder.css";

const phone = window.matchMedia("(max-width: 740px), (max-aspect-ratio: 4/5)");
const watchPhone = (changed: () => void) => {
  phone.addEventListener("change", changed);
  return () => phone.removeEventListener("change", changed);
};

export default function Work() {
  const narrow = useSyncExternalStore(watchPhone, () => phone.matches);
  // /work#pwc opens the folder at that job
  const { hash } = useLocation();
  // This page is very tall, so a link followed from the middle of it must start the next page at
  // its top. The Back button is left alone: the browser restores that position itself.
  const followed = useRef(false);
  useLayoutEffect(
    () => () => {
      if (followed.current) window.scrollTo({ top: 0, behavior: "instant" });
    },
    [],
  );
  const Layout = narrow ? FolderPhone : Folder;
  return (
    <div
      className="work-folder"
      onClick={(event) => {
        if ((event.target as Element).closest('a[href^="/"]')) followed.current = true;
      }}
    >
      <Layout start={hash.slice(1)} />
      <Footer theme="folder" />
    </div>
  );
}
