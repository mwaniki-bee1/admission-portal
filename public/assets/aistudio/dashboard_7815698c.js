// dashboard.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, onSnapshot, updateDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

// Top Card & Summary DOM Elements
const welcomeMessage = document.getElementById('welcomeMessage');
const studentNameDisplay = document.getElementById('studentNameDisplay');
const admissionNoDisplay = document.getElementById('admissionNoDisplay');
const programmeDisplay = document.getElementById('programmeDisplay');
const levelDisplay = document.getElementById('levelDisplay');
const totalBilledDisplay = document.getElementById('totalBilledDisplay');
const totalPaidDisplay = document.getElementById('totalPaidDisplay');
const balanceDisplay = document.getElementById('balanceDisplay');
const logoutBtn = document.getElementById('logoutBtn');

// Personal Information Card DOM Elements
const admissionNoProfileDisplay = document.getElementById('admissionNoProfileDisplay');
const idNoDisplay = document.getElementById('idNoDisplay');
const fullNameDisplay = document.getElementById('fullNameDisplay');
const emailDisplay = document.getElementById('emailDisplay');
const phoneDisplay = document.getElementById('phoneDisplay');
const genderDisplay = document.getElementById('genderDisplay');
const dobDisplay = document.getElementById('dobDisplay');

// Inline Editing Elements
const updateProfileBtn = document.getElementById('updateProfileBtn');
const profileInputs = document.querySelectorAll('.profile-input:not(.locked-input)');
let isEditing = false;

// Mobile Menu Toggle
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');

if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => {
        navMenu.classList.toggle('active');
    });
}

// 1. Secure the page and listen to student profile & balances in real time
onAuthStateChanged(auth, (user) => {
    if (user) {
        const docRef = doc(db, "students", user.uid);

        onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const studentData = docSnap.data();

                const profileImage = document.getElementById('profileImage');
                if (profileImage) {
                    if (studentData.profilePicBase64) {
                        profileImage.src = studentData.profilePicBase64;
                    } else if (studentData.fullName) {
                        const encodedName = encodeURIComponent(studentData.fullName);
                        profileImage.src = `https://ui-avatars.com/api/?name=${encodedName}&background=bec3cf&color=3d4468`;
                    }
                }

                // Populate Top Profile Card
                if (welcomeMessage && studentData.fullName) {
                    const firstName = studentData.fullName.split(' ')[0];
                    welcomeMessage.textContent = `Welcome back, ${firstName}`;
                }
                if (studentNameDisplay) studentNameDisplay.textContent = studentData.fullName || "--";
                if (admissionNoDisplay) admissionNoDisplay.textContent = studentData.admissionNumber || "--";
                if (programmeDisplay) programmeDisplay.textContent = studentData.programme || "Programme Not Set";
                if (levelDisplay) levelDisplay.textContent = studentData.currentStage || "Term 1";

                // Populate Financial Summary Cards
                const billed = Number(studentData.totalBilled) || 0;
                const paid = Number(studentData.totalPaid) || 0;
                const balance = billed - paid;

                if (totalBilledDisplay) totalBilledDisplay.textContent = `Ksh. ${billed.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
                if (totalPaidDisplay) totalPaidDisplay.textContent = `Ksh. ${paid.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
                if (balanceDisplay) balanceDisplay.textContent = `Ksh. ${balance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;

                // Populate Personal Information Inputs (only when not actively editing)
                if (!isEditing) {
                    if (admissionNoProfileDisplay) admissionNoProfileDisplay.value = studentData.admissionNumber || "--";
                    if (idNoDisplay) idNoDisplay.value = studentData.idNumber || "--";
                    if (fullNameDisplay) fullNameDisplay.value = studentData.fullName || "--";
                    if (emailDisplay) emailDisplay.value = studentData.email || user.email || "--";
                    if (phoneDisplay) phoneDisplay.value = studentData.phone || "--";
                    if (genderDisplay) genderDisplay.value = studentData.gender || "--";
                    if (dobDisplay) dobDisplay.value = studentData.dob || "";
                }
            } else {
                console.warn("No student profile document found in Firestore for UID:", user.uid);
                if (emailDisplay) emailDisplay.value = user.email || "--";
            }
        }, (error) => {
            console.error("Error listening to student data:", error);
        });
    } else {
        window.location.replace("index.html");
    }
    
});


// 2. Toggle Inline Edit Mode and Save to Firestore
if (updateProfileBtn) {
    updateProfileBtn.addEventListener('click', async () => {
        const user = auth.currentUser;
        if (!user) return;

        if (!isEditing) {
            // Switch TO Edit Mode
            isEditing = true;
            updateProfileBtn.textContent = "Save Changes";
            updateProfileBtn.style.color = "#198754";

            profileInputs.forEach(input => {
                input.disabled = false;
                if (input.value === "--") input.value = ""; // Clear placeholder dashes for typing
            });

            if (idNoDisplay) idNoDisplay.focus();

        } else {
            // Switch TO View Mode (Save Data)
            isEditing = false;
            updateProfileBtn.textContent = "Saving...";
            updateProfileBtn.disabled = true;

            try {
                const docRef = doc(db, "students", user.uid);

                await updateDoc(docRef, {
                    idNumber: idNoDisplay.value.trim() || "--",
                    phone: phoneDisplay.value.trim() || "--",
                    gender: genderDisplay.value || "--",
                    dob: dobDisplay.value || ""
                });

                profileInputs.forEach(input => {
                    input.disabled = true;
                    if (!input.value.trim() && input.type !== "date") input.value = "--";
                });

                updateProfileBtn.textContent = "Update Profile";
                updateProfileBtn.style.color = "";

            } catch (error) {
                console.error("Error updating profile:", error);
                alert("Failed to save changes. Please try again.");
                isEditing = true;
                updateProfileBtn.textContent = "Save Changes";
            } finally {
                updateProfileBtn.disabled = false;
            }
        }
    });
}

// 3. Logout Handler
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error signing out:", error);
            alert("Failed to log out. Please try again.");
        }
    });
}
// --- BASE64 PROFILE PICTURE UPLOAD ---
const avatarContainer = document.getElementById('avatarContainer');
const profilePicInput = document.getElementById('profilePicInput');
const profileImage = document.getElementById('profileImage');

if (avatarContainer && profilePicInput) {
    avatarContainer.addEventListener('click', () => {
        profilePicInput.click();
    });
}

if (profilePicInput) {
    profilePicInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const user = auth.currentUser;
        if (!user) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = async () => {
                // Resize image to max 250x250px using an offscreen canvas
                const canvas = document.createElement('canvas');
                const MAX_SIZE = 250;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_SIZE) {
                        height *= MAX_SIZE / width;
                        width = MAX_SIZE;
                    }
                } else {
                    if (height > MAX_SIZE) {
                        width *= MAX_SIZE / height;
                        height = MAX_SIZE;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                // Compress to JPEG at 80% quality (~15KB - 25KB string)
                const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);

                try {
                    const docRef = doc(db, "students", user.uid);
                    await updateDoc(docRef, {
                        profilePicBase64: compressedBase64
                    });

                    if (profileImage) profileImage.src = compressedBase64;
                } catch (error) {
                    console.error("Error saving profile picture:", error);
                    alert("Failed to save profile picture. Please try again.");
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    });
}