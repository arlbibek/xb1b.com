import { MusicPlayer } from "@/components/MusicPlayer";

// /projects, /support and /ne/support share this layout so the player stays
// mounted (and the song keeps playing) while moving between them. The landing
// sits outside it and ships no client JS.
export default function ListenLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <MusicPlayer />
    </>
  );
}
