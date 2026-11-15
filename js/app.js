const params = new URLSearchParams(window.location.search);
const savedOnly = params.get("saved") === "1";
const featuredJobs = document.querySelector("#featuredJobs");
const jobContainer = document.querySelector("#jobContainer");
const jobDetails = document.querySelector("#jobDetails");

function readIds(key) {
    try {
        const ids = JSON.parse(localStorage.getItem(key));
        return Array.isArray(ids) ? ids : [];
    } catch {
        return [];
    }
}

function storeIds(key, ids) {
    try {
        localStorage.setItem(key, JSON.stringify(ids));
    } catch {
        // Fallback if localStorage is unavailable
    }
}

let savedIds = readIds("jobpilot-saved");
const appliedIds = readIds("jobpilot-applied");

function updateSavedBadge() {
    const badges = document.querySelectorAll("#navSavedBadge");
    badges.forEach(badge => {
        badge.textContent = savedIds.length;
        badge.style.display = savedIds.length > 0 ? "inline-block" : "none";
    });
}

function showToast(message) {
    const existing = document.querySelector(".toast-notice");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.className = "toast-notice";
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.2s ease";
        setTimeout(() => toast.remove(), 200);
    }, 2600);
}

function salaryText(job) {
    return "₹" + job.salary.toLocaleString("en-IN") + " / year";
}

function bookmarkSvg(saved) {
    return `<svg width="17" height="17" viewBox="0 0 24 24" fill="${saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
    </svg>`;
}

function getCompanyStyle(company) {
    const colors = [
        { bg: "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)", text: "#1e40af", border: "#93c5fd" },
        { bg: "linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)", text: "#92400e", border: "#fcd34d" },
        { bg: "linear-gradient(135deg, #d1fae5 0%, #a7f3d0 100%)", text: "#065f46", border: "#6ee7b7" },
        { bg: "linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)", text: "#5b21b6", border: "#c4b5fd" },
        { bg: "linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%)", text: "#9f1239", border: "#fda4af" },
        { bg: "linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)", text: "#3730a3", border: "#a5b4fc" }
    ];
    let sum = 0;
    for (let i = 0; i < company.length; i++) sum += company.charCodeAt(i);
    return colors[sum % colors.length];
}

function jobCard(job) {
    const saved = savedIds.includes(job.id);
    const style = getCompanyStyle(job.company);
    const wpClass = (job.workplace || "").toLowerCase().replace(/[^a-z]/g, "");

    return `
        <article class="job-card">
            <div class="job-card-top">
                <span class="company-logo" aria-hidden="true" style="background:${style.bg}; color:${style.text}; border-color:${style.border};">
                    ${job.company[0]}
                </span>
                <button type="button" class="save-job" data-save="${job.id}"
                    aria-label="Save ${job.title}" aria-pressed="${saved}">
                    ${bookmarkSvg(saved)}
                </button>
            </div>
            <h3>${job.title}</h3>
            <p class="company-name">${job.company}</p>
            <div class="job-meta">
                <span class="meta-chip workplace-${wpClass}">${job.workplace}</span>
                <span class="meta-chip">${job.city}</span>
                <span class="meta-chip">${job.type}</span>
                <span class="meta-chip">${job.experience}</span>
            </div>
            <div class="skills">
                ${job.skills.map(skill => `<span>${skill}</span>`).join("")}
            </div>
            <div class="job-card-bottom">
                <span class="job-salary">${salaryText(job)}</span>
                <a class="view-job" href="job-details.html?id=${job.id}" aria-label="View ${job.title} details">
                    View Details →
                </a>
            </div>
        </article>`;
}

function renderJobs() {
    const keyword = document.querySelector("#keyword").value.trim().toLowerCase();
    const location = document.querySelector("#location").value.trim().toLowerCase();
    const types = Array.from(document.querySelectorAll(".job-type-filter:checked"), input => input.value);
    const workplaces = Array.from(document.querySelectorAll(".location-filter:checked"), input => input.value);
    const experience = document.querySelector("#experienceFilter").value;

    const results = jobs.filter(job => {
        const searchText = [job.title, job.company, job.type, ...job.skills].join(" ").toLowerCase();
        const locationText = (job.city + " " + job.workplace).toLowerCase();

        return (!savedOnly || savedIds.includes(job.id)) &&
            searchText.includes(keyword) &&
            locationText.includes(location) &&
            (!types.length || types.includes(job.type)) &&
            (!workplaces.length || workplaces.includes(job.workplace)) &&
            (!experience || experience === job.experience);
    });

    if (document.querySelector("#sortJobs").value === "salary") {
        results.sort((first, second) => second.salary - first.salary);
    }

    document.querySelector("#resultCount").textContent = results.length + (results.length === 1 ? " job" : " jobs");
    jobContainer.innerHTML = results.map(jobCard).join("");
    const noJobs = document.querySelector("#noJobs");
    noJobs.hidden = results.length > 0;
    if (savedOnly && savedIds.length === 0) {
        noJobs.querySelector("h3").textContent = "No saved jobs yet";
        noJobs.querySelector("p").textContent = "Click the bookmark icon on any position to save it here for later.";
    }
}

function showJobDetails() {
    const job = jobs.find(listing => String(listing.id) === params.get("id"));

    if (!job) {
        jobDetails.innerHTML = `
            <div class="job-details-container" style="text-align: center; padding: 60px 24px;">
                <div class="no-jobs-icon" style="margin-bottom: 16px; color: var(--text-light);">
                    <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="11" cy="11" r="8"></circle>
                        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                </div>
                <h2>Job Listing Not Found</h2>
                <p style="color: var(--text-muted); margin: 8px 0 24px;">The job listing you are looking for might have been filled or expired.</p>
                <a class="view-job" href="jobs.html">Browse All Open Positions →</a>
            </div>`;
        return;
    }

    document.title = job.title + " at " + job.company + " - JobPilot";
    const saved = savedIds.includes(job.id);
    const applied = appliedIds.includes(job.id);
    const style = getCompanyStyle(job.company);

    jobDetails.innerHTML = `
        <p class="back-link">
            <a class="view-job" href="jobs.html">Back to all listings</a>
        </p>
        <div class="job-details-container">
            <div class="job-detail-header">
                <span class="company-logo large" aria-hidden="true" style="background:${style.bg}; color:${style.text}; border-color:${style.border};">
                    ${job.company[0]}
                </span>
                <div>
                    <h1>${job.title}</h1>
                    <p class="company-name">${job.company} · ${job.city}</p>
                </div>
            </div>

            <div class="detail-highlights">
                <div class="highlight-box">
                    <div class="highlight-label">Annual Salary</div>
                    <div class="highlight-value">${salaryText(job)}</div>
                </div>
                <div class="highlight-box">
                    <div class="highlight-label">Workplace</div>
                    <div class="highlight-value">${job.workplace} · ${job.city}</div>
                </div>
                <div class="highlight-box">
                    <div class="highlight-label">Job Type</div>
                    <div class="highlight-value">${job.type}</div>
                </div>
                <div class="highlight-box">
                    <div class="highlight-label">Experience</div>
                    <div class="highlight-value">${job.experience}</div>
                </div>
            </div>

            <div class="detail-actions">
                <button type="button" class="apply-button" id="applyJob" ${applied ? "disabled" : ""}>
                    ${applied ? "Application Submitted" : "Apply for this Position"}
                </button>
                <button type="button" class="save-button" data-save="${job.id}" aria-pressed="${saved}">
                    ${bookmarkSvg(saved)}
                    <span>${saved ? "Saved in Bookmarks" : "Save Listing"}</span>
                </button>
            </div>
            <p class="application-note" id="applicationNote" role="status">
                ${applied ? "Your application was recorded in this browser." : "Sample position: Quick 1-click test application."}
            </p>

            <hr>

            <section class="description-section">
                <h2>About the Role</h2>
                <p>${job.description}</p>
            </section>

            <section class="description-section">
                <h2>Key Responsibilities</h2>
                <ul>
                    ${job.tasks.map(task => `<li>${task}</li>`).join("")}
                </ul>
            </section>

            <section class="description-section">
                <h2>Required Skills & Tech</h2>
                <div class="skills-tags">
                    ${job.skills.map(s => `<span>${s}</span>`).join("")}
                </div>
            </section>
        </div>`;

    document.querySelector("#applyJob").addEventListener("click", event => {
        appliedIds.push(job.id);
        storeIds("jobpilot-applied", appliedIds);
        event.target.textContent = "Application Submitted";
        event.target.disabled = true;
        document.querySelector("#applicationNote").textContent = "Your application was recorded in this browser.";
        showToast("Application submitted successfully!");
    });
}

// Initializations
updateSavedBadge();

if (featuredJobs) {
    featuredJobs.innerHTML = jobs.slice(0, 4).map(jobCard).join("");
}

if (jobContainer) {
    const searchForm = document.querySelector("#jobSearch");
    const filters = document.querySelector(".filter-sidebar");
    document.querySelector("#keyword").value = params.get("keyword") || "";
    document.querySelector("#location").value = params.get("location") || "";

    for (const checkbox of document.querySelectorAll(".job-type-filter")) {
        checkbox.checked = checkbox.value === params.get("type");
    }

    if (savedOnly) {
        document.title = "Saved Jobs - JobPilot";
        document.querySelector(".jobs-header h1").textContent = "Saved positions";
        document.querySelector(".jobs-header p").textContent = "All the job opportunities you have bookmarked in this browser.";
        const activeNav = document.querySelector(".nav-links .active");
        if (activeNav) {
            activeNav.removeAttribute("aria-current");
            activeNav.classList.remove("active");
        }
        const savedLink = document.querySelector('a[href="jobs.html?saved=1"]');
        if (savedLink) {
            savedLink.classList.add("active");
            savedLink.setAttribute("aria-current", "page");
        }
    }

    searchForm.addEventListener("submit", event => {
        event.preventDefault();
        renderJobs();
    });
    filters.addEventListener("change", renderJobs);
    document.querySelector("#sortJobs").addEventListener("change", renderJobs);
    document.querySelector("#clearFilters").addEventListener("click", () => {
        searchForm.reset();
        for (const checkbox of filters.querySelectorAll('input[type="checkbox"]')) {
            checkbox.checked = false;
        }
        document.querySelector("#experienceFilter").value = "";
        document.querySelector("#sortJobs").value = "latest";
        renderJobs();
        showToast("Filters reset");
    });
    renderJobs();
}

if (jobDetails) {
    showJobDetails();
}

document.addEventListener("click", event => {
    const button = event.target.closest("[data-save]");
    if (!button) return;

    const id = Number(button.dataset.save);
    const wasSaved = savedIds.includes(id);
    if (wasSaved) {
        savedIds = savedIds.filter(savedId => savedId !== id);
    } else {
        savedIds.push(id);
    }
    storeIds("jobpilot-saved", savedIds);
    updateSavedBadge();

    showToast(wasSaved ? "Removed from bookmarks" : "Saved to bookmarks!");

    if (jobContainer && savedOnly) {
        renderJobs();
        document.querySelector("#resultCount").focus();
    } else {
        button.setAttribute("aria-pressed", String(!wasSaved));
        if (button.classList.contains("save-button")) {
            button.innerHTML = `${bookmarkSvg(!wasSaved)} <span>${!wasSaved ? "Saved in Bookmarks" : "Save Listing"}</span>`;
        } else {
            button.innerHTML = bookmarkSvg(!wasSaved);
        }
    }
});

window.addEventListener("pageshow", event => {
    if (event.persisted) window.location.reload();
});
