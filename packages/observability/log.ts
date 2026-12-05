type Event={requestId:string;operation:string;outcome:'accepted'|'rejected'|'failed'};
export function logOutcome(event:Event){
 console.info(JSON.stringify({timestamp:new Date().toISOString(),...event}));
}
