import doorwayScene from "../../assets/doorway-study-room.png";

export function BackgroundLayer() {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-stone-700"
      aria-hidden="true"
    >
      <img
        src={doorwayScene}
        alt=""
        className="h-full w-full object-cover brightness-[1.42] contrast-[1.02] saturate-[1.12]"
      />
      <div className="absolute inset-0 bg-[linear-gradient(115deg,rgba(255,247,224,0.26)_0%,rgba(255,242,205,0.16)_34%,rgba(255,255,255,0.04)_80%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_47%_44%,rgba(255,236,198,0.36),rgba(250,250,250,0.04)_72%)]" />
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/8 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/28 via-black/8 to-transparent" />
    </div>
  );
}
