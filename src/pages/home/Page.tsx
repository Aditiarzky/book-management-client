import { useEffect } from "react";
import HomeComponent from "./Component";
import GuestLayout from "../layouts/GuestLayout";
import { setMetaTags } from "@/utils/meta";

export default function Home() {

  useEffect(() => {
    setMetaTags({
      title: `Baca Manga & Light Novel Bahasa Indonesia | Riztranslation`,
      description: "Baca manga, light novel, dan web manga bahasa Indonesia gratis. Terjemahan Riztranslation, chapter terbaru diperbarui rutin.",
      image: 'https://i.imgur.com/uaZ4pwN.jpeg',
      url: window.location.href,
    })
  }, [])

  return (
    <GuestLayout>
      <HomeComponent />
    </GuestLayout>
  );
}
