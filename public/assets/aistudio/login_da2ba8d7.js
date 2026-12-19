// login.js
import { 
    signInWithEmailAndPassword, 
    GoogleAuthProvider, 
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { auth } from "./firebase-config.js";

// DOM Elements
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const googleLoginBtn = document.getElementById('googleLoginBtn');

// --- 1. GOOGLE SIGN IN ---
if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', async () => {
        const provider = new GoogleAuthProvider();
        try {
            // This triggers the Google account chooser popup
            const result = await signInWithPopup(auth, provider);
            console.log("Logged in with Google:", result.user.email);
            window.location.replace("dashboard.html");
        } catch (error) {
            console.error("Google login failed:", error);
            alert("Google Sign-In failed. Please try again.");
        }
    });
}

// --- 2. STANDARD EMAIL/PASSWORD LOGIN ---
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault(); 
        
        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        
        submitBtn.textContent = "Authenticating...";
        submitBtn.disabled = true;

        try {
            await signInWithEmailAndPassword(auth, email, password);
            window.location.replace("dashboard.html");
        } catch (error) {
            console.error("Login failed:", error.code);
            alert("Invalid email or password.");
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}
// --- 3. PASSWORD VISIBILITY TOGGLE ---
const passwordToggle = document.getElementById('passwordToggle');
const eyeOpen = document.querySelector('.eye-open');
const eyeClosed = document.querySelector('.eye-closed');

if (passwordToggle && passwordInput) {
    passwordToggle.addEventListener('click', () => {
        if (passwordInput.type === 'password') {
            // Show password
            passwordInput.type = 'text';
            if (eyeOpen) eyeOpen.style.display = 'none';
            if (eyeClosed) eyeClosed.style.display = 'block';
        } else {
            // Hide password
            passwordInput.type = 'password';
            if (eyeOpen) eyeOpen.style.display = 'block';
            if (eyeClosed) eyeClosed.style.display = 'none';
        }
    });
}