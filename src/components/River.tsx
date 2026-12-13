export default function River({ panorama = false }: { panorama?: boolean }) {
  return <svg className="river" viewBox="0 0 240 120" preserveAspectRatio={panorama ? "xMidYMax meet" : "xMidYMax slice"} shapeRendering="crispEdges" aria-hidden="true">
    {panorama && <>
      <path fill="#9e6175" d="M-400 80V55h380v-8h12v8h260v-5h18v5h370v25z"/>
      <path fill="#563e58" d="M-400 80V65h340v-6h36v6h284v-8h24v8h360v15z"/>
      <path fill="#447679" d="M-400 76h1040v44H-400z"/>
      <path fill="#79aaa1" d="M-400 79h1040v2H-400zm347 12h35v2h-35zm305 8h32v2h-32z"/>
      <path fill="#ffc476" d="M-42 64h6v6h-6zm10 0h6v6h-6zm296 0h6v6h-6zm10 0h6v6h-6z"/>
      <path fill="#663b37" d="M-400 109h1040v11H-400z"/>
      <path fill="#dc8550" d="M-400 110h1040v3H-400z"/>
    </>}
    <path className="sun" fill="#ffda97" d="M72 44h12v3h4v4h3v12h-3v4h-4v3H72v-3h-4v-4h-3V51h3v-4h4zM12 34h24v2H12zm9-3h9v3h-9zm90 14h37v2h-37z"/>
    <path fill="#9e6175" d="M0 73V55h14v5h13v-7h8v10h14v-6h9v9h52V54h14v6h70v-8h13v9h33v14z"/>
    <path fill="#563e58" d="M0 78V64h36v6h43v-5h10v-5h4v-6h4v-9h2v9h4v6h4v5h7v5h44v-8h48v4h34v13z"/>
    <path fill="#447679" d="M0 76h240v44H0z"/>
    <path fill="#79aaa1" d="M0 79h240v2H0zM5 97h41v2H5zm105-8h70v2h-70zm-9 16h48v2h-48zm90-12h43v2h-43z"/>
    <path fill="#ffc476" d="M61 78h33v2H61zm9 6h14v2H70zm-5 6h26v2H65zm6 6h13v2H71zM12 68h5v5h-5zm9 0h5v5h-5zm150-2h5v5h-5z"/>
    <g className="boat"><path fill="#3e3041" d="M60 90h38l-5 5H65zm7-7h2v8h-2zm18 0h2v8h-2z"/><path fill="#ce6250" d="M64 84l4-4h17l5 4z"/></g>
    <path fill="#663b37" d="M0 0h6v120H0zM234 0h6v120h-6zM0 109h240v11H0z"/>
    <path fill="#dc8550" d="M0 110h240v3H0z"/>
  </svg>;
}
