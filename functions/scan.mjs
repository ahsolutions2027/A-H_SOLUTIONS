import {connect} from 'node:net';
export function scan(bytes){
  const host=process.env.CLAMAV_HOST;
  if(!host)throw Error('Scanner unavailable');
  return new Promise((resolve,reject)=>{
    const socket=connect({host,port:Number(process.env.CLAMAV_PORT||3310)});
    let response='';
    socket.setTimeout(30000,()=>socket.destroy(Error('Scanner timed out')));
    socket.once('error',reject);
    socket.on('data',chunk=>{response+=chunk.toString();if(response.length>2048)socket.destroy(Error('Invalid scanner response'))});
    socket.once('close',()=>{
      const answer=response.replace(/\0$/,'').trim();
      if(answer==='stream: OK')resolve('clean');
      else if(answer.endsWith(' FOUND'))resolve('flagged');
      else reject(Error('Incomplete scan'));
    });
    socket.once('connect',()=>{
      socket.write('zINSTREAM\0');
      for(let offset=0;offset<bytes.length;offset+=65536){
        const chunk=bytes.subarray(offset,offset+65536),header=Buffer.alloc(4);
        header.writeUInt32BE(chunk.length);socket.write(header);socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });
  });
}
