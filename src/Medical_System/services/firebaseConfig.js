// Rename this file to firebaseConfig.js and fill in your Firebase web app config
// You can get these values from Firebase Console > Project Settings > General > Your apps > SDK setup and configuration

export const firebaseConfig = {
  apiKey: "AIzaSyC4ZJdYQSAaK0lLR8xsTRfiWNCi-EtV5k4",
  authDomain: "home-automation-385a6.firebaseapp.com",
  databaseURL: "https://home-automation-385a6-default-rtdb.firebaseio.com",
  projectId: "home-automation-385a6",
  storageBucket: "home-automation-385a6.firebasestorage.app",
  messagingSenderId: "1057234954780",
  appId: "1:1057234954780:web:c09257b8d7a653443f0dd9",
  measurementId: "G-ZPWLDD8891"
};

// Optional: configure an SMS API endpoint for "Alert Contact" from the public emergency view.
// Example: Cloud Function/Any HTTP endpoint that accepts POST { to: "+911234567890", body: "..." }
// Leave smsApiUrl empty to disable API button (the UI will fall back to device SMS/Call links).
export const emergencyConfig = {
  smsApiUrl: "", // e.g., "https://YOUR_CLOUD_FUNCTION_URL/sendSms"
  smsApiKey: ""  // if your API requires a key, add it here (sent as Authorization: Bearer <key>)
};
