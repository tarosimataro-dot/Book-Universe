import Link from "next/link";

export default function Home() {
  return (
    <main style={{ maxWidth: 640, margin: "80px auto", padding: "0 24px" }}>
      <p style={{ color: "var(--sub)", fontSize: 12, letterSpacing: ".1em" }}>公開検証版・招待制</p>
      <h1 style={{ fontSize: 28, margin: "8px 0 16px" }}>1冊の本から、世界が広がる。</h1>
      <p style={{ color: "var(--sub)" }}>読者の画面（宇宙）は次の段で作る。いまは作り手の管理画面だけが動く。</p>
      <p><Link href="/admin">管理画面へ →</Link></p>
    </main>
  );
}
