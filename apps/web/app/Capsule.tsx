import Link from 'next/link';
export function Capsule({type}:{type:'payments'|'telecalling'}){
  const payment=type==='payments';
  return <Link className={'capsule '+type} href={'/services/'+type}>
    <svg aria-hidden="true" viewBox="0 0 250 420" preserveAspectRatio="xMidYMid slice">
      <defs><pattern id={'grid-'+type} width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="currentColor" opacity=".13"/></pattern></defs>
      <rect width="250" height="420" fill={'url(#grid-'+type+')'}/>
      {payment?<g transform="translate(9 117) rotate(-13 114 90)">
        <rect x="13" y="50" width="196" height="120" rx="16" fill="#708ca3" stroke="#243c52" strokeWidth="2"/>
        <rect x="22" y="36" width="196" height="120" rx="16" fill="#bed0da" stroke="#243c52" strokeWidth="2"/>
        <rect x="31" y="22" width="196" height="120" rx="16" fill="#e8edf0" stroke="#243c52" strokeWidth="2"/>
        <rect x="31" y="50" width="196" height="21" fill="#203950"/>
        <path d="M51 110h51m-51 8h29m102-7h24" stroke="#6a8192" strokeWidth="4"/>
        <circle cx="180" cy="91" r="8" fill="#d9a426"/><circle cx="190" cy="91" r="8" fill="#c83e1d"/>
      </g>:<g transform="translate(44 99) rotate(10 84 87)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 117V82a70 70 0 0 1 140 0v43" stroke="#4d2c1e" strokeWidth="21" fill="none"/>
        <path d="M11 91V82a70 70 0 0 1 140 0v15" stroke="#f3d8bd" strokeWidth="10" fill="none"/>
        <rect x="-2" y="91" width="39" height="74" rx="19" fill="#f8eee0" stroke="#503328" strokeWidth="3"/>
        <rect x="130" y="91" width="39" height="74" rx="19" fill="#efdbbe" stroke="#503328" strokeWidth="3"/>
        <path d="M150 163q-5 32-49 32" fill="none" stroke="#503328" strokeWidth="7"/><rect x="78" y="185" width="31" height="14" rx="7" fill="#503328"/>
      </g>}
    </svg>
    <span>{payment?'Fintech KYC pod':'Telecom care desk'} <b aria-hidden="true">›</b></span>
  </Link>;
}
