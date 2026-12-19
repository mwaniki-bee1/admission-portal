// sign-up.js
import { 
    createUserWithEmailAndPassword, 
    GoogleAuthProvider, 
    signInWithPopup 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
    doc, 
    setDoc, 
    getDoc, 
    collection, 
    addDoc 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";
import { calculateTermFee } from "./fee-catalog.js";

// DOM Elements
const signupForm = document.getElementById('signupForm');
const fullNameInput = document.getElementById('fullName');
const admissionNoInput = document.getElementById('admissionNo');
const programmeInput = document.getElementById('programme');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const googleSignupBtn = document.getElementById('googleSignupBtn');

// --- 0. ADMISSION NUMBER INPUT MASK (e.g., B144/45522/2025) ---
if (admissionNoInput) {
    admissionNoInput.addEventListener('input', (e) => {
        const raw = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
        let formatted = raw.substring(0, 4);
        if (raw.length > 4) formatted += '/' + raw.substring(4, 9);
        if (raw.length > 9) formatted += '/' + raw.substring(9, 13);
        e.target.value = formatted;
    });
}

// --- 1. STANDARD EMAIL/PASSWORD SIGN UP ---
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const fullName = fullNameInput.value.trim();
        const admissionNo = admissionNoInput.value.trim().toUpperCase();
        const programme = programmeInput.value;
        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        if (!fullName || !admissionNo || !programme || !email || !password) {
            alert("Please fill in all fields and select your programme.");
            return;
        }
        
        const submitBtn = signupForm.querySelector('button[type="submit"]');
        const btnTextSpan = submitBtn.querySelector('.btn-text');
        const originalText = btnTextSpan ? btnTextSpan.textContent : submitBtn.textContent;
        
        if (btnTextSpan) btnTextSpan.textContent = "Creating Account...";
        submitBtn.disabled = true;

        try {
            // 1. Create the user in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Calculate Term 1 fees tailored to the chosen Kangaru VTC course
            const feeBreakdown = calculateTermFee(programme);

            // 3. Save student profile with tailored billing to Firestore
            await setDoc(doc(db, "students", user.uid), {
                fullName: fullName,
                admissionNumber: admissionNo,
                programme: programme,
                currentStage: "Term 1",
                email: email,
                totalBilled: feeBreakdown.total,
                totalPaid: 0,
                createdAt: new Date().toISOString()
            });

            // 4. Record the opening Term 1 invoice in the student's ledger subcollection
            await addDoc(collection(db, "students", user.uid, "transactions"), {
                date: new Date().toISOString(),
                reference: `INV-${Date.now().toString().slice(-6)}`,
                description: `Term 1 Fees - ${programme}`,
                category: "Tuition",
                type: "DEBIT",
                amount: feeBreakdown.total,
                status: "Billed"
            });

            console.log("Account and tailored fee ledger created successfully!");
            window.location.replace("dashboard.html");

        } catch (error) {
            console.error("Sign up error:", error.code);
            let errorMessage = "Failed to create account. Please try again.";
            
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = "This email is already registered. Please sign in.";
            } else if (error.code === 'auth/weak-password') {
                errorMessage = "Password should be at least 6 characters.";
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = "Please enter a valid email address.";
            }
            
            alert(errorMessage);
        } finally {
            if (btnTextSpan) btnTextSpan.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}

// --- 2. GOOGLE SIGN UP / SIGN IN ---
if (googleSignupBtn) {
    googleSignupBtn.addEventListener('click', async () => {
        const provider = new GoogleAuthProvider();
        try {
            const result = await signInWithPopup(auth, provider);
            const user = result.user;

            // Check if this user already exists in our Firestore database
            const docRef = doc(db, "students", user.uid);
            const docSnap = await getDoc(docRef);

            // If they don't exist yet, create a base profile for them
            if (!docSnap.exists()) {
                await setDoc(docRef, {
                    fullName: user.displayName || "New Student",
                    admissionNumber: "PENDING",
                    programme: "PENDING",
                    currentStage: "Term 1",
                    email: user.email,
                    totalBilled: 0,
                    totalPaid: 0,
                    createdAt: new Date().toISOString()
                });
            }
            
            window.location.replace("dashboard.html");
            
        } catch (error) {
            console.error("Google sign up failed:", error);
            alert("Google verification failed. Please try again.");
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
            passwordInput.type = 'text';
            if (eyeOpen) eyeOpen.style.display = 'none';
            if (eyeClosed) eyeClosed.style.display = 'block';
        } else {
            passwordInput.type = 'password';
            if (eyeOpen) eyeOpen.style.display = 'block';
            if (eyeClosed) eyeClosed.style.display = 'none';
        }
    });
}