// Shape library: SVG path data in a 100x100 box. Add new shapes here only.
const c=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const star=(n,ro,ri)=>{let p='';for(let i=0;i<n*2;i++){const r=i%2?ri:ro,a=Math.PI*i/n-Math.PI/2;p+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1)}return p+'Z'};
const flower=[0,1,2,3,4].map(i=>c(50+26*Math.cos(i*1.2566),50+26*Math.sin(i*1.2566),17)).join('')+c(50,50,10);
const S=(id,name,d,stroke)=>({id,name,d,stroke:!!stroke});
export const CATEGORIES=[
{id:'nature',name:'Nature',shapes:[
S('butterfly','Butterfly','M50 50C30 10 5 20 15 45C20 55 35 55 50 50C35 58 20 75 35 85C45 90 50 65 50 50ZM50 50C70 10 95 20 85 45C80 55 65 55 50 50C65 58 80 75 65 85C55 90 50 65 50 50Z'),
S('flower','Flower',flower),S('leaf','Leaf','M50 5C85 30 85 70 50 95C15 70 15 30 50 5Z'),
S('petal','Petal','M50 8C92 22 92 78 50 94C8 78 8 22 50 8Z'),
S('bird','Bird','M5 40C25 20 40 35 50 50C60 35 75 20 95 40C75 40 60 55 50 75C40 55 25 40 5 40Z'),
S('cloud','Cloud',c(32,58,22)+c(55,45,26)+c(75,60,20)+'M20 62H90V80H20Z'),
S('mushroom','Mushroom','M8 55C8 15 92 15 92 55ZM40 55H60V92H40Z')]},
{id:'geometric',name:'Geometric',shapes:[
S('circle','Circle',c(50,50,44)),S('triangle','Triangle','M50 8L94 90H6Z'),S('square','Square','M12 12H88V88H12Z'),
S('diamond','Diamond','M50 5L95 50L50 95L5 50Z'),S('hexagon','Hexagon','M25 7H75L98 50L75 93H25L2 50Z'),
S('abstract','Abstract','M10 10H50V50H90V90H50V50H10Z')]},
{id:'decorative',name:'Decorative',shapes:[
S('star','Star',star(5,46,19)),S('heart','Heart','M50 90C10 60 5 30 25 15C40 5 50 20 50 25C50 20 60 5 75 15C95 30 90 60 50 90Z'),
S('sparkle','Sparkle','M50 0C55 35 65 45 100 50C65 55 55 65 50 100C45 65 35 55 0 50C35 45 45 35 50 0Z'),
S('moon','Moon','M65 8A44 44 0 1 0 65 92A36 36 0 1 1 65 8Z'),S('dot','Dot',c(50,50,14)),
S('cross','Cross','M40 5H60V40H95V60H60V95H40V60H5V40H40Z'),S('burst','Burst',star(8,46,24)),S('tiny','Tiny diamond','M50 22L70 50L50 78L30 50Z')]},
{id:'artistic',name:'Artistic',shapes:[
S('doodle','Doodle','M10 60Q25 10 40 60T70 60T95 40',1),S('scribble','Scribble','M10 20L90 30L15 45L85 58L20 72L80 85',1),
S('swirl','Swirl','M50 50C50 40 62 40 62 50C62 65 38 65 38 48C38 28 70 28 70 52C70 80 25 80 25 45',1),
S('stroke','Brush stroke','M10 80C30 20 60 90 90 20',1),S('mini','Mini illustration','M20 80V40L50 15L80 40V80ZM42 80V58H58V80Z',1)]}];
export const BY_ID=Object.fromEntries(CATEGORIES.flatMap(c=>c.shapes).map(s=>[s.id,s]));
