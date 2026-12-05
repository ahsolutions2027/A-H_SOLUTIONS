'use client';
import {useState} from 'react';
export function Estimator(){const [seats,select]=useState(10);return <div><h3>Plan a shift</h3><p>Illustrative assumption: each seat is scheduled for eight hours. Breaks and attendance will change available time.</p><label>Seats <select value={seats} onChange={e=>select(Number(e.target.value))}>{[10,25,50].map(n=><option key={n}>{n}</option>)}</select></label><p aria-live="polite"><strong>{seats*8}</strong> scheduled seat-hours</p></div>}
