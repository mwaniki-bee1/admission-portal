// Import Firebase Authentication requirements
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { app } from "./firebase-config.js"; // Adjust this path if your config file is named differently

const auth = getAuth(app);

// Neumorphism Login Form
class NeumorphismLoginForm extends FormUtils.LoginFormBase {
    constructor() {
        super({
            hideOnSuccess: ['.social-login', '.signup-link'],
            cardSelector: '.login-card',
            
            // Replaces the demo auth with real Firebase login
            authenticate: async (email, password) => {
                try {
                    const userCredential = await signInWithEmailAndPassword(auth, email, password);
                    
                    // Redirect to the portal dashboard on success
                    setTimeout(() => {
                        window.location.href = "dashboard.html";
                    }, 1500);

                    return { success: true, user: userCredential.user };
                } catch (error) {
                    // Firebase error messages are passed to the form to display
                    let errorMessage = "Login failed. Please try again.";
                    if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                        errorMessage = "Invalid email or password.";
                    }
                    throw new Error(errorMessage);
                }
            }
        });
    }

    decorate() {
        if (FormUtils.prefersReducedMotion()) return;
        
        // Hover scale on neumorphic surfaces
        document.querySelectorAll('.neu-icon, .neu-checkbox, .neu-social').forEach(el => {
            el.addEventListener('mouseenter', () => { el.style.transform = 'scale(1.05)'; });
            el.addEventListener('mouseleave', () => { el.style.transform = 'scale(1)'; });
        });

        // Ambient light shadow that follows mouse
        const card = document.querySelector('.login-card');
        if (card) {
            document.addEventListener('mousemove', (e) => {
                if (FormUtils.prefersReducedMotion()) return;
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
                const y = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
                card.style.boxShadow = `${x * 30}px ${y * 30}px 60px #bec3cf, ${-x * 30}px ${-y * 30}px 60px #ffffff`;
            });
        }
    }

    onInputFocus(e) {
        super.onInputFocus(e);
        const group = e.target.closest('.neu-input');
        if (group) group.style.transform = 'scale(0.98)';
    }

    onInputBlur(e) {
        super.onInputBlur(e);
        const group = e.target.closest('.neu-input');
        if (group) group.style.transform = 'scale(1)';
    }
}

document.addEventListener('DOMContentLoaded', () => new NeumorphismLoginForm());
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