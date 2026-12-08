const zlib=require('zlib'),fs=require('fs');
const s=256,raw=Buffer.alloc((s*4+1)*s);
for(let y=0;y<s;y++){raw[y*(s*4+1)]=0;for(let x=0;x<s;x++){
 const o=y*(s*4+1)+1+x*4,r=(x-127.5)**2+(y-127.5)**2<120**2;
 const k=(Math.abs((y-170)+(x-72))<14&&x>=62&&x<=112&&y>=128)||(Math.abs((y-170)+(x-112)*1.6)<14&&x>=104&&x<=196&&y<=178&&y>=72);
 const c=r?(k?[255,255,255]:[99,102,241]):[0,0,0];raw[o]=c[0];raw[o+1]=c[1];raw[o+2]=c[2];raw[o+3]=r?255:0;}}
const crcT=[...Array(256)].map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return ~c>>>0};
const ch=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
const ih=Buffer.alloc(13);ih.writeUInt32BE(s,0);ih.writeUInt32BE(s,4);ih[8]=8;ih[9]=6;
fs.writeFileSync(__dirname+'/icon.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',zlib.deflateSync(raw)),ch('IEND',Buffer.alloc(0))]));
