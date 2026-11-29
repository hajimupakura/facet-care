import { SITE_MARKUP } from "@/lib/site-markup";
import SiteScripts from "@/components/SiteScripts";

// Marketing homepage. The markup is server-rendered; the small script adds the role previews and the demo form.
export default function Home() {
  return (
    <>
      <link rel="stylesheet" href="/site/site.css" precedence="default" />
      <div dangerouslySetInnerHTML={{ __html: SITE_MARKUP }} />
      <SiteScripts />
    </>
  );
}
