// Use the same laminated glass and bottom channel on decks, stairs and walks.
export function glassInfill(side,material,y0,y1=y0){
  const rise=y1-y0,foot=rise===0?.068:.2
  function strip(offset,height,depth,finish){
    const mesh=side.part((y0+y1)/2+offset,height,depth,finish)
    if(!rise)return
    // Shear a private copy so the end cuts remain vertical at the posts.
    const geometry=mesh.geometry=mesh.geometry.clone()
    const p=geometry.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+p.getX(i)*rise/height)
    geometry.computeVertexNormals()
  }
  strip((foot+.99)/2,.99-foot,.017,material)
  strip(foot,rise===0?.064:.032,.05,'#555b5b')
}
