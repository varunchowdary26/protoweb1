/*
    Glow & Grace Beauty Parlour
    Booking + Dashboard System
    Data stored in browser localStorage.
*/

const STORAGE_KEY = "glowGraceBookings";

function getBookings() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        console.error("Unable to read bookings:", error);
        return [];
    }
}

function saveBookings(bookings) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

/* =========================
   CUSTOMER BOOKING PAGE
========================= */

const bookingForm = document.getElementById("bookingForm");

if (bookingForm) {
    const dateInput = document.getElementById("appointmentDate");
    if (dateInput) {
        const today = new Date().toISOString().split("T")[0];
        dateInput.min = today;
    }

    bookingForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const name = document.getElementById("customerName").value.trim();
        const phone = document.getElementById("customerPhone").value.trim();
        const email = document.getElementById("customerEmail").value.trim();
        const serviceElement = document.getElementById("service");
        const service = serviceElement.value;
        const selectedOption = serviceElement.options[serviceElement.selectedIndex];
        const price = Number(selectedOption.dataset.price || 0);
        const date = document.getElementById("appointmentDate").value;
        const time = document.getElementById("appointmentTime").value;
        const notes = document.getElementById("notes").value.trim();

        const paymentMethodElement = document.querySelector('input[name="paymentMethod"]:checked');
        const paymentMethod = paymentMethodElement ? paymentMethodElement.value : "";

        if (!name || !phone || !service || !date || !time || !paymentMethod) {
            alert("Please fill in all required details and select a payment method.");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            alert("Please enter a valid 10-digit phone number.");
            return;
        }

        const bookings = getBookings();
        const duplicate = bookings.some(booking => booking.date === date && booking.time === time);

        if (duplicate) {
            alert("This time slot is already booked. Please select another time.");
            return;
        }

        const newBooking = {
            id: Date.now().toString(),
            name,
            phone,
            email,
            service,
            price,
            date,
            time,
            notes,
            paymentMethod,
            paymentStatus: paymentMethod === "CASH" ? "UNPAID" : "PENDING",
            createdAt: new Date().toISOString()
        };

        bookings.push(newBooking);
        saveBookings(bookings);
        showSuccessModal(newBooking);
        bookingForm.reset();
    });
}

/* =========================
   SUCCESS MODAL
========================= */

function showSuccessModal(booking) {
    const modal = document.getElementById("successModal");
    const summary = document.getElementById("appointmentSummary");

    if (!modal || !summary) return;

    summary.innerHTML = `
        <strong>${escapeHTML(booking.name)}</strong><br>
        ${escapeHTML(booking.service)}<br>
        📅 ${formatDate(booking.date)}<br>
        🕐 ${formatTime(booking.time)}<br>
        📞 ${escapeHTML(booking.phone)}
    `;

    modal.classList.add("show");
}

function closeModal() {
    const modal = document.getElementById("successModal");
    if (modal) modal.classList.remove("show");
}

/* =========================
   DASHBOARD
========================= */

const bookingsTable = document.getElementById("bookingsTable");

if (bookingsTable) {
    const monthFilter = document.getElementById("monthFilter");
    const searchInput = document.getElementById("searchBookings");

    const now = new Date();
    const currentMonth = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");

    if (monthFilter) {
        monthFilter.value = currentMonth;
        monthFilter.addEventListener("change", updateDashboard);
    }

    if (searchInput) {
        searchInput.addEventListener("input", updateDashboard);
    }

    updateDashboard();
}

function updateDashboard() {
    const monthFilter = document.getElementById("monthFilter");
    const searchInput = document.getElementById("searchBookings");

    if (!monthFilter) return;

    const selectedMonth = monthFilter.value;
    const search = (searchInput?.value || "").toLowerCase().trim();
    const allBookings = getBookings();

    let filtered = allBookings.filter(function(booking) {
        const bookingMonth = booking.date.substring(0, 7);
        const matchesMonth = bookingMonth === selectedMonth;
        const matchesSearch = !search ||
            booking.name.toLowerCase().includes(search) ||
            booking.phone.includes(search) ||
            booking.service.toLowerCase().includes(search);

        return matchesMonth && matchesSearch;
    });

    filtered.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

    updateStats(filtered);
    updateServiceAnalytics(filtered);
    updateSummary(filtered);
    updateBookingsTable(filtered);
}

/* =========================
   STATISTICS & HELPERS
========================= */

function updateStats(bookings) {
    const totalBookings = document.getElementById("totalBookings");
    const totalCustomers = document.getElementById("totalCustomers");
    const totalRevenue = document.getElementById("totalRevenue");
    const topService = document.getElementById("topService");

    if (!totalBookings) return;

    totalBookings.textContent = bookings.length;
    const customers = new Set(bookings.map(b => b.phone));
    totalCustomers.textContent = customers.size;

    const revenue = bookings.reduce((sum, b) => sum + Number(b.price || 0), 0);
    totalRevenue.textContent = formatCurrency(revenue);

    const serviceCounts = getServiceCounts(bookings);
    const sorted = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1]);
    topService.textContent = sorted.length ? sorted[0][0] : "—";
}

function getServiceCounts(bookings) {
    const counts = {};
    bookings.forEach(b => {
        counts[b.service] = (counts[b.service] || 0) + 1;
    });
    return counts;
}

function updateServiceAnalytics(bookings) {
    const container = document.getElementById("serviceAnalytics");
    if (!container) return;

    const counts = getServiceCounts(bookings);
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

    if (!sorted.length) {
        container.innerHTML = `
            <div class="empty-state" style="display:block;padding:30px 0">
                <div>📊</div>
                <p>No booking data for this month yet.</p>
            </div>
        `;
        return;
    }

    const maximum = sorted[0][1];
    container.innerHTML = sorted.map(([service, count]) => {
        const percentage = Math.round((count / maximum) * 100);
        return `
            <div class="service-row">
                <span class="service-name">${escapeHTML(service)}</span>
                <span class="service-count">${count} booking${count !== 1 ? "s" : ""}</span>
                <div class="progress">
                    <div style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

function updateSummary(bookings) {
    const summary = document.getElementById("summaryInsight");
    if (!summary) return;

    if (!bookings.length) {
        summary.innerHTML = `<p>Start accepting appointments to see your monthly business insights here.</p>`;
        return;
    }

    const counts = getServiceCounts(bookings);
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const mostPopular = sorted[0];
    const revenue = bookings.reduce((sum, b) => sum + Number(b.price || 0), 0);

    summary.innerHTML = `
        <p>Your most popular service this month is <strong>${escapeHTML(mostPopular[0])}</strong> with <strong>${mostPopular[1]}</strong> booking${mostPopular[1] !== 1 ? "s" : ""}.</p><br>
        <p>You have received <strong>${bookings.length}</strong> appointment${bookings.length !== 1 ? "s" : ""} with an estimated revenue of <strong>${formatCurrency(revenue)}</strong>.</p>
    `;
}

function updateBookingsTable(bookings) {
    const table = document.getElementById("bookingsTable");
    const empty = document.getElementById("emptyBookings");

    if (!table) return;

    if (!bookings.length) {
        table.innerHTML = "";
        if (empty) empty.style.display = "block";
        return;
    }

    if (empty) empty.style.display = "none";

    table.innerHTML = bookings.map(booking => `
        <tr>
            <td>
                <strong>${escapeHTML(booking.name)}</strong>
                ${booking.email ? `<br><small style="color:#999">${escapeHTML(booking.email)}</small>` : ""}
            </td>
            <td>${escapeHTML(booking.phone)}</td>
            <td>${escapeHTML(booking.service)}</td>
            <td>${formatDate(booking.date)}</td>
            <td>${formatTime(booking.time)}</td>
            <td><strong>${formatCurrency(booking.price)}</strong></td>
        </tr>
    `).join("");
}

function exportCSV() {
    const bookings = getBookings();
    if (!bookings.length) {
        alert("There are no bookings to export.");
        return;
    }

    const rows = [["Customer", "Phone", "Email", "Service", "Price", "Date", "Time", "Notes"]];
    bookings.forEach(b => {
        rows.push([b.name, b.phone, b.email, b.service, b.price, b.date, b.time, b.notes]);
    });

    const csv = rows.map(r => r.map(val => `"${String(val || "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `glow-grace-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount || 0);
}

function formatDate(dateString) {
    if (!dateString) return "—";
    const date = new Date(dateString + "T00:00:00");
    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function formatTime(timeString) {
    if (!timeString) return "—";
    const [hour, minute] = timeString.split(":");
    const date = new Date();
    date.setHours(Number(hour), Number(minute));
    return date.toLocaleTimeString("en-IN", {
        hour: "numeric",
        minute: "2-digit"
    });
}

function escapeHTML(value) {
    return String(value || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}