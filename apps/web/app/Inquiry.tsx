import {SubmitForm} from './SubmitForm';
export function Inquiry({kind='contact'}:{kind?:'contact'|'quote'}){
  if(process.env.INTAKE_ENABLED!=='1')return <p>Call the Srinagar office on <a href="tel:+919103547706">91035 47706</a> to discuss your requirements. Online submissions are currently closed.</p>;
  return <SubmitForm kind={kind}/>;
}
