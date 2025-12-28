import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { initFirebase } from './firebase';

let recaptcha;

function getRecaptcha(containerId) {
  initFirebase();
  const auth = getAuth();
  if (recaptcha) return recaptcha;
  recaptcha = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
  return recaptcha;
}

export async function sendPhoneOtp(phoneNumber, containerId='recaptcha-container') {
  initFirebase();
  const auth = getAuth();
  const verifier = getRecaptcha(containerId);
  return await signInWithPhoneNumber(auth, phoneNumber, verifier);
}
