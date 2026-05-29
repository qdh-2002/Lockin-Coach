import doorwayScene from "../../assets/doorway-study-room.png";

export function BackgroundLayer() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-stone-800"
      aria-hidden="true"
    >
      <img
        src={doorwayScene}
        alt=""
        className="h-full w-full object-cover brightness-[1.22] contrast-[1.04] saturate-[1.08]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,244,214,0.18)_0%,rgba(255,244,214,0.1)_32%,rgba(24,24,27,0.12)_76%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_47%_44%,rgba(255,229,181,0.2),rgba(24,24,27,0.22)_72%)]" />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/52 via-black/18 to-transparent" />
    </div>
  );
}
