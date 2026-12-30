import { useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";
import { useNextPageFromTop } from "@/hooks/useNextPageFromTop";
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
  const Layout = narrow ? FolderPhone : Folder;
  return (
    <div className="work-folder" onClick={useNextPageFromTop()}>
      <Layout start={hash.slice(1)} />
      <Footer theme="folder" />
    </div>
  );
}
