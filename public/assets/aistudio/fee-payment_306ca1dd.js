// fee-payment.js
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { 
    doc, 
    getDoc, 
    updateDoc, 
    collection, 
    addDoc, 
    query, 
    orderBy, 
    onSnapshot, 
    increment 
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";
import { EXTRA_CHARGES } from "./fee-catalog.js";

const RENDER_BASE_URL = "https://kvtc-mpesa-backend.onrender.com";
const DARAJA_API_URL = `${RENDER_BASE_URL}/api/mpesa/stkpush`;

// Wake up Render's free server in the background as soon as the student opens this page
fetch(RENDER_BASE_URL).catch(() => {});

const mpesaForm = document.getElementById('mpesaForm');
const payCategory = document.getElementById('payCategory');
const payAmount = document.getElementById('payAmount');
const payPhone = document.getElementById('payPhone');
const paybillAcc = document.getElementById('paybillAcc');
const transactionTableBody = document.getElementById('transactionTableBody');
const logoutBtn = document.getElementById('logoutBtn');

// Mobile Menu Toggle
const mobileMenuBtn = document.getElementById('mobile-menu');
const navMenu = document.getElementById('nav-menu');
if (mobileMenuBtn && navMenu) {
    mobileMenuBtn.addEventListener('click', () => navMenu.classList.toggle('active'));
}

let currentStudent = null;

// Auto-fill exact amount when selecting Hostel or Retake
if (payCategory) {
    payCategory.addEventListener('change', () => {
        if (payCategory.value === "Hostel") {
            payAmount.value = EXTRA_CHARGES["Hostel Accommodation (Per Term)"];
        } else if (payCategory.value === "Exam_Retake") {
            payAmount.value = EXTRA_CHARGES["Supplementary / Retake Exam Fee"];
        } else {
            payAmount.value = "";
        }
    });
}

onAuthStateChanged(auth, async (user) => {
    if (!user) return window.location.replace("index.html");

    const docSnap = await getDoc(doc(db, "students", user.uid));
    if (docSnap.exists()) {
        currentStudent = docSnap.data();
        if (paybillAcc) paybillAcc.textContent = currentStudent.admissionNumber || "N/A";
        if (payPhone && currentStudent.phone && currentStudent.phone !== "--") {
            payPhone.value = currentStudent.phone;
        }
    }

    // Real-time listener: updates the table automatically when Render's callback writes the receipt
    const q = query(collection(db, "students", user.uid, "transactions"), orderBy("date", "desc"));
    onSnapshot(q, (snapshot) => {
        if (!transactionTableBody) return;
        if (snapshot.empty) {
            transactionTableBody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No transactions recorded yet.</td></tr>`;
            return;
        }

        transactionTableBody.innerHTML = "";
        snapshot.forEach((docItem) => {
            const tx = docItem.data();
            const dateStr = new Date(tx.date).toLocaleDateString('en-GB', {
                day: '2-digit', month: 'short', year: 'numeric'
            });
            const isCredit = tx.type === "CREDIT";
            const badgeClass = tx.status === "Successful" ? "success" : (tx.status === "Billed" ? "info" : "warning");

            transactionTableBody.innerHTML += `
                <tr>
                    <td>${dateStr}</td>
                    <td><strong>${tx.reference}</strong></td>
                    <td>${tx.description}</td>
                    <td style="color: ${isCredit ? '#009e77' : '#3d4468'}; font-weight: 600;">
                        ${isCredit ? '+' : '-'} ${Number(tx.amount).toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </td>
                    <td><span class="status-badge ${badgeClass}">${tx.status}</span></td>
                </tr>
            `;
        });
    });
});

// Trigger M-Pesa Daraja STK Push
if (mpesaForm) {
    mpesaForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const user = auth.currentUser;
        if (!user || !currentStudent) return;

        const amount = Number(payAmount.value);
        const category = payCategory ? payCategory.value : "Tuition";

        // Normalize Kenyan phone number to 2547XXXXXXXX / 2541XXXXXXXX
        let phone = payPhone.value.trim().replace(/\s+/g, '');
        if (phone.startsWith('+')) phone = phone.slice(1);
        if (phone.startsWith('0')) phone = '254' + phone.slice(1);

        if (!/^254(7|1)\d{8}$/.test(phone)) {
            alert("Please enter a valid Safaricom M-Pesa number (e.g., 0712345678).");
            return;
        }

        const submitBtn = mpesaForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = "Sending STK Push...";
        submitBtn.disabled = true;

        try {
            // 1. Send payload matching mpesa-server.js expectations
            const response = await fetch(DARAJA_API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    uid: user.uid,
                    phoneNumber: phone,
                    amount: amount,
                    category: category,
                    admissionNumber: currentStudent.admissionNumber
                })
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.errorMessage || "STK Push failed");

            // 2. If paying for Hostel/Retake, record the corresponding Debit charge
            if (category === "Hostel" || category === "Exam_Retake") {
                const desc = category === "Hostel"
                    ? "Hostel Accommodation Charge (Per Term)"
                    : "Supplementary / Retake Exam Charge";

                await addDoc(collection(db, "students", user.uid, "transactions"), {
                    date: new Date().toISOString(),
                    reference: `CHG-${Date.now().toString().slice(-6)}`,
                    description: desc,
                    category: category,
                    type: "DEBIT",
                    amount: amount,
                    status: "Billed"
                });

                await updateDoc(doc(db, "students", user.uid), {
                    totalBilled: increment(amount)
                });
            }

            alert(`M-Pesa prompt sent to ${phone}. Enter your PIN on your phone — your receipt will appear in the table below automatically.`);
            mpesaForm.reset();

        } catch (err) {
            console.error("Daraja Error:", err);
            alert("Could not initiate M-Pesa prompt: " + err.message);
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await signOut(auth);
    });
}