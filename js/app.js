$(document).ready(function () {
    const params = new URLSearchParams(window.location.search);
    const savedOnly = params.get("saved") === "1";

    function readArray(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key) || "[]");
            if (Array.isArray(value)) return value;
            showToast("Saved browser data could not be read.");
            return [];
        } catch (err) {
            showToast("Saved browser data could not be read.");
            return [];
        }
    }

    function storeValue(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (err) {
            showToast("Changes could not be saved in this browser.");
            return false;
        }
    }

    function storeIds(key, ids) {
        return storeValue(key, ids);
    }

    let savedIds = readArray("jobpilot-saved").filter(Number.isFinite);
    let applications = readArray("jobpilot-applications").filter(function (application) {
        return application && Number.isFinite(Number(application.jobId));
    });
    let hasApplicationRecords = false;
    try {
        hasApplicationRecords = localStorage.getItem("jobpilot-applications") !== null;
    } catch (err) {
        showToast("Application history could not be read from this browser.");
    }

    let appliedIds = applications
        .map(function (application) { return Number(application.jobId); })
        .filter(Number.isFinite);

    if (!hasApplicationRecords) {
        readArray("jobpilot-applied").filter(Number.isFinite).forEach(function (jobId) {
            if (!appliedIds.includes(jobId)) {
                applications.push({
                    jobId: jobId,
                    applicationId: "JP-OLD-" + String(jobId).padStart(3, "0"),
                    submittedAt: null,
                    status: "Submitted",
                    legacy: true
                });
                appliedIds.push(jobId);
            }
        });
        if (applications.length) storeValue("jobpilot-applications", applications);
    }

    function updateSavedBadge() {
        const $badge = $("#navSavedBadge");
        $badge.text(savedIds.length);
        if (savedIds.length > 0) {
            $badge.show();
        } else {
            $badge.hide();
        }
    }

    function updateApplicationBadge() {
        const $badge = $("#navApplicationsBadge");
        $badge.text(applications.length);
        $badge.toggle(applications.length > 0);
        $("#applicationCount").text(applications.length + (applications.length === 1 ? " application" : " applications"));
    }

    function showToast(message) {
        $(".toast-notice").remove();
        const $toast = $("<div>")
            .addClass("toast-notice")
            .attr({ role: "status", "aria-live": "polite" })
            .text(message)
            .appendTo("body");

        setTimeout(function () {
            $toast.fadeOut(200, function () {
                $(this).remove();
            });
        }, 2400);
    }

    function salaryText(job) {
        return "₹" + job.salary.toLocaleString("en-IN") + " / year";
    }

    function formatApplicationDate(value) {
        if (!value) return "Date unavailable";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "Date unavailable";
        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function jobCard(job) {
        const isSaved = savedIds.includes(job.id);
        const isApplied = appliedIds.includes(job.id);

        return `
            <article class="job-card" data-job-id="${job.id}">
                <div class="job-card-header">
                    <div class="company-info">
                        <span class="company-logo" aria-hidden="true">${job.company.charAt(0)}</span>
                        <div>
                            <div class="company-name">${job.company}</div>
                            <div class="posted-date">Posted ${job.postedDate}</div>
                        </div>
                    </div>
                </div>

                <button type="button" class="job-title" data-details="${job.id}">
                    ${job.title}
                </button>

                <div class="job-meta-list">
                    <span class="job-meta-item">${job.city} (${job.workplace})</span>
                    <span class="job-meta-item employment-type">${job.type}</span>
                    <span class="job-meta-item">${job.experience}</span>
                </div>

                <div class="job-salary-row">${salaryText(job)}</div>

                <div class="skills">
                    ${job.skills.map(function (skill) {
                        return "<span>" + skill + "</span>";
                    }).join("")}
                </div>

                <div class="job-card-actions">
                    <button type="button" class="btn-primary" data-apply="${job.id}" ${isApplied ? "disabled" : ""}>
                        ${isApplied ? "Applied" : "Apply Now"}
                    </button>
                    <button type="button" class="btn-secondary ${isSaved ? "saved" : ""}" data-save="${job.id}" aria-pressed="${isSaved}">
                        ${isSaved ? "Saved" : "Save Job"}
                    </button>
                </div>
            </article>
        `;
    }

    function renderHomeSections() {
        const categoryItems = [
            { label: "Software Development", category: "Software Development" },
            { label: "Data Analytics", category: "Data & Analytics" },
            { label: "UI/UX Design", category: "Design" },
            { label: "Marketing", category: "Marketing" },
            { label: "Internships", type: "Internship" }
        ];

        $("#popularCategories").html(categoryItems.map(function (item) {
            const count = jobs.filter(function (job) {
                return item.type ? job.type === item.type : job.category === item.category;
            }).length;
            const query = item.type ? "type=" + encodeURIComponent(item.type) :
                "category=" + encodeURIComponent(item.category);
            return `<a class="category-card" href="jobs.html?${query}">
                <strong>${item.label}</strong><span>${count} ${count === 1 ? "opening" : "openings"}</span>
            </a>`;
        }).join(""));

        $("#statJobs").text(jobs.length);
        $("#statCategories").text(new Set(jobs.map(function (job) { return job.category; })).size);
        $("#statRemote").text(jobs.filter(function (job) { return job.workplace === "Remote"; }).length);
        $("#statInternships").text(jobs.filter(function (job) { return job.type === "Internship"; }).length);
    }

    function renderApplications() {
        const $list = $("#applicationsList");
        if (!$list.length) return;

        $("#applicationsEmpty").prop("hidden", applications.length > 0);
        $list.toggle(applications.length > 0);
        $list.html(applications.map(function (application) {
            const job = jobs.find(function (item) {
                return item.id === Number(application.jobId);
            });
            if (!job) return "";

            const stages = ["Submitted", "Under Review", "Interview", "Final Decision"];
            return `<article class="application-card">
                <div class="application-card-heading">
                    <div>
                        <h2>${job.title}</h2>
                        <p class="company-name">${job.company}</p>
                    </div>
                    <span class="status-badge">${application.status || "Submitted"}</span>
                </div>
                <dl class="application-meta">
                    <div><dt>Application ID</dt><dd>${application.applicationId || "JP-OLD-" + String(job.id).padStart(3, "0")}</dd></div>
                    <div><dt>Submitted</dt><dd>${formatApplicationDate(application.submittedAt)}</dd></div>
                </dl>
                <div class="application-timeline" aria-label="Application progress">
                    ${stages.map(function (stage, index) {
                        const state = index === 0 ? "complete current" : "";
                        return `<div class="timeline-stage ${state}" aria-current="${index === 0 ? "step" : "false"}">
                            <span class="timeline-marker">${index === 0 ? "&#10003;" : index + 1}</span>
                            <span>${stage}</span>
                        </div>`;
                    }).join("")}
                </div>
                <div class="application-actions">
                    <a class="btn-primary" href="job-details.html?id=${job.id}">View Job Details</a>
                    <button type="button" class="btn-secondary withdraw-button" data-withdraw="${job.id}">Withdraw Application</button>
                </div>
            </article>`;
        }).join(""));
    }

    function getRelevanceScore(job, keyword, skillCompany, location) {
        let score = 0;
        const title = job.title.toLowerCase();
        const company = job.company.toLowerCase();
        const skills = job.skills.join(" ").toLowerCase();
        const loc = (job.city + " " + job.workplace).toLowerCase();

        if (keyword) {
            if (title.includes(keyword)) score += 3;
            if (job.category.toLowerCase().includes(keyword)) score += 2;
            if (skills.includes(keyword)) score += 1;
        }
        if (skillCompany) {
            if (company.includes(skillCompany)) score += 2;
            if (skills.includes(skillCompany)) score += 2;
        }
        if (location && loc.includes(location)) {
            score += 2;
        }
        return score;
    }

    function renderJobs() {
        const keyword = ($("#keyword").val() || "").trim().toLowerCase();
        const skillCompany = ($("#skillCompany").val() || "").trim().toLowerCase();
        const locationInput = ($("#location").val() || "").trim().toLowerCase();
        const category = $("#categoryFilter").val() || "";
        const locationSelect = $("#locationFilter").val() || "";
        const salaryRange = $("#salaryFilter").val() || "";
        const experience = $("#experienceFilter").val() || "";
        const sortBy = $("#sortJobs").val() || "latest";

        const types = $(".job-type-filter:checked").map(function () {
            return $(this).val();
        }).get();

        const workplaces = $(".location-filter:checked").map(function () {
            return $(this).val();
        }).get();

        const results = jobs.filter(function (job) {
            const keywordHaystack = [job.title, job.company, job.category, job.type, job.description, ...job.skills].join(" ").toLowerCase();
            const skillCompanyHaystack = [job.company, ...job.skills].join(" ").toLowerCase();
            const locationHaystack = (job.city + " " + job.workplace).toLowerCase();

            let matchesSalary = true;
            if (salaryRange === "0-300000") {
                matchesSalary = job.salary <= 300000;
            } else if (salaryRange === "300000-600000") {
                matchesSalary = job.salary > 300000 && job.salary <= 600000;
            } else if (salaryRange === "600000+") {
                matchesSalary = job.salary > 600000;
            }

            return (!savedOnly || savedIds.includes(job.id)) &&
                (!keyword || keywordHaystack.includes(keyword)) &&
                (!skillCompany || skillCompanyHaystack.includes(skillCompany)) &&
                (!locationInput || locationHaystack.includes(locationInput)) &&
                (!category || job.category === category) &&
                (!locationSelect || job.city === locationSelect) &&
                matchesSalary &&
                (!experience || job.experience === experience) &&
                (types.length === 0 || types.includes(job.type)) &&
                (workplaces.length === 0 || workplaces.includes(job.workplace));
        });

        if (sortBy === "salary") {
            results.sort(function (a, b) {
                return b.salary - a.salary;
            });
        } else if (sortBy === "relevance") {
            results.sort(function (a, b) {
                const diff = getRelevanceScore(b, keyword, skillCompany, locationInput) -
                             getRelevanceScore(a, keyword, skillCompany, locationInput);
                return diff !== 0 ? diff : a.postedDaysAgo - b.postedDaysAgo;
            });
        } else {
            results.sort(function (a, b) {
                return a.postedDaysAgo - b.postedDaysAgo;
            });
        }

        $("#resultCount").text(results.length + (results.length === 1 ? " job" : " jobs"));
        $("#jobContainer").html(results.map(jobCard).join(""));

        const $noJobs = $("#noJobs");
        if (results.length === 0) {
            if (savedOnly && savedIds.length === 0) {
                $noJobs.find("h3").text("No saved jobs yet");
                $noJobs.find("p").text("Click Save Job on any listing to bookmark it here.");
            } else {
                $noJobs.find("h3").text("No jobs found");
                $noJobs.find("p").text("Try adjusting your search keywords or resetting the filters to view more listings.");
            }
            $noJobs.removeAttr("hidden").show();
        } else {
            $noJobs.attr("hidden", true).hide();
        }
    }

    function openDetailsModal(jobId) {
        const job = jobs.find(function (item) {
            return item.id === jobId;
        });
        if (!job) return;

        const isSaved = savedIds.includes(job.id);
        const isApplied = appliedIds.includes(job.id);

        $("#modalJobTitle").text(job.title);
        $("#modalJobCompany").text(job.company + " · " + job.city + " (" + job.workplace + ") · Posted " + job.postedDate);

        $("#modalJobBody").html(`
            <div class="modal-meta-grid">
                <div class="highlight-box">
                    <div class="highlight-label">Annual Salary</div>
                    <div class="highlight-value">${salaryText(job)}</div>
                </div>
                <div class="highlight-box">
                    <div class="highlight-label">Category</div>
                    <div class="highlight-value">${job.category}</div>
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
            <div class="modal-section">
                <h4>About the Role</h4>
                <p>${job.description}</p>
            </div>
            <div class="modal-section">
                <h4>Key Responsibilities</h4>
                <ul>
                    ${job.tasks.map(function (task) {
                        return "<li>" + task + "</li>";
                    }).join("")}
                </ul>
            </div>
            <div class="modal-section">
                <h4>Required Skills</h4>
                <div class="skills">
                    ${job.skills.map(function (skill) {
                        return "<span>" + skill + "</span>";
                    }).join("")}
                </div>
            </div>
        `);

        $("#modalSaveBtn")
            .attr("data-save", job.id)
            .toggleClass("saved", isSaved)
            .text(isSaved ? "Saved" : "Save Job");

        $("#modalApplyBtn")
            .attr("data-apply", job.id)
            .prop("disabled", isApplied)
            .text(isApplied ? "Applied" : "Apply Now");

        $("#jobDetailsModal").removeAttr("hidden").css("display", "flex");
    }

    function openApplyModal(jobId) {
        const job = jobs.find(function (item) {
            return item.id === jobId;
        });
        if (!job) {
            showToast("This job listing is no longer available.");
            return;
        }
        if (appliedIds.includes(job.id)) {
            showToast("You have already applied for this job.");
            return;
        }

        $("#jobDetailsModal").attr("hidden", true).hide();
        $("#applyForm")[0].reset();
        $("#applyJobId").val(job.id);
        $("#applyModalTitle").text("Apply for " + job.title);
        $("#applyModalSubtitle").text(job.company + " · " + job.city + " (" + job.workplace + ")");
        $("#applyModal").removeAttr("hidden").css("display", "flex");
    }

    function closeAllModals() {
        $(".modal-overlay").attr("hidden", true).css("display", "none");
    }

    function renderJobDetailsPage() {
        const $details = $("#jobDetails");
        if (!$details.length) return;

        const job = jobs.find(function (item) {
            return String(item.id) === params.get("id");
        });

        if (!job) {
            $details.html(`
                <div class="job-details-container" style="text-align:center;">
                    <h2>Job Listing Not Found</h2>
                    <p style="margin: 12px 0 16px; color: var(--text-secondary);">The job listing you are looking for may have been removed.</p>
                    <a href="jobs.html" class="btn-primary">Browse All Jobs</a>
                </div>
            `);
            return;
        }

        document.title = job.title + " - JobPilot";
        const isSaved = savedIds.includes(job.id);
        const isApplied = appliedIds.includes(job.id);

        $details.html(`
            <p class="back-link"><a href="jobs.html">&larr; Back to Find Jobs</a></p>
            <div class="job-details-container">
                <div class="job-detail-header">
                    <span class="company-logo large" aria-hidden="true">${job.company.charAt(0)}</span>
                    <div>
                        <h1>${job.title}</h1>
                        <p class="company-name">${job.company} · ${job.city} (${job.workplace}) · Posted ${job.postedDate}</p>
                    </div>
                </div>

                <div class="detail-highlights">
                    <div class="highlight-box">
                        <div class="highlight-label">Annual Salary</div>
                        <div class="highlight-value">${salaryText(job)}</div>
                    </div>
                    <div class="highlight-box">
                        <div class="highlight-label">Category</div>
                        <div class="highlight-value">${job.category}</div>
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
                    <button type="button" class="btn-primary" data-apply="${job.id}" ${isApplied ? "disabled" : ""}>
                        ${isApplied ? "Applied" : "Apply Now"}
                    </button>
                    <button type="button" class="btn-secondary ${isSaved ? "saved" : ""}" data-save="${job.id}" aria-pressed="${isSaved}">
                        ${isSaved ? "Saved" : "Save Job"}
                    </button>
                </div>

                <section class="description-section">
                    <h2>About the Role</h2>
                    <p>${job.description}</p>
                </section>

                <section class="description-section">
                    <h2>Key Responsibilities</h2>
                    <ul>
                        ${job.tasks.map(function (task) {
                            return "<li>" + task + "</li>";
                        }).join("")}
                    </ul>
                </section>

                <section class="description-section">
                    <h2>Required Skills</h2>
                    <div class="skills">
                        ${job.skills.map(function (skill) {
                            return "<span>" + skill + "</span>";
                        }).join("")}
                    </div>
                </section>
            </div>
        `);
    }

    // Initialize navbar badge
    updateSavedBadge();
    updateApplicationBadge();
    renderHomeSections();
    renderApplications();

    // Homepage: Featured Jobs (6 cards -> 2 rows of 3 on desktop)
    if ($("#featuredJobs").length) {
        $("#featuredJobs").html(jobs.slice(0, 6).map(jobCard).join(""));
    }

    // Homepage: Clickable popular search keywords
    $(".popular-tag").on("click", function () {
        const kw = $(this).data("keyword") || "";
        const skill = $(this).data("skill") || "";
        const loc = $(this).data("location") || "";
        const type = $(this).data("type") || "";

        $("#heroKeyword").val(kw);
        $("#heroSkillCompany").val(skill);
        $("#heroLocation").val(loc);
        $("#heroType").val(type);

        $("#heroSearchForm").trigger("submit");
    });

    // Find Jobs Page
    if ($("#jobContainer").length) {
        $("#keyword").val(params.get("keyword") || "");
        $("#skillCompany").val(params.get("skillCompany") || "");
        $("#location").val(params.get("location") || "");
        if (params.get("category")) {
            $("#categoryFilter").val(params.get("category"));
        }

        const typeParam = params.get("type");
        if (typeParam) {
            $(".job-type-filter").each(function () {
                if ($(this).val() === typeParam) {
                    $(this).prop("checked", true);
                }
            });
        }

        if (savedOnly) {
            document.title = "Saved Jobs - JobPilot";
            $(".jobs-header-text h1").text("Saved Jobs");
            $(".jobs-header-text p").text("Bookmarked positions saved in this browser.");
            $(".nav-links a").removeClass("active").removeAttr("aria-current");
            $('.nav-links a[href="jobs.html?saved=1"]').addClass("active").attr("aria-current", "page");
        }

        $("#jobSearch").on("submit", function (event) {
            event.preventDefault();
            renderJobs();
        });

        $("#keyword, #skillCompany, #location").on("input change", renderJobs);
        $("#categoryFilter, #locationFilter, #salaryFilter, #experienceFilter, .job-type-filter, .location-filter").on("change", renderJobs);
        $("#sortJobs").on("change", renderJobs);

        $("#clearFilters").on("click", function () {
            $("#jobSearch")[0].reset();
            $(".filter-sidebar input[type='checkbox']").prop("checked", false);
            $("#categoryFilter, #locationFilter, #salaryFilter, #experienceFilter").val("");
            $("#sortJobs").val("latest");
            renderJobs();
            showToast("Filters reset");
        });

        renderJobs();
    }

    // Job Details Page
    renderJobDetailsPage();

    // Open Job Details Modal
    $(document).on("click", "[data-details]", function () {
        const jobId = Number($(this).attr("data-details"));
        openDetailsModal(jobId);
    });

    // Open Application Modal
    $(document).on("click", "[data-apply]", function () {
        const jobId = Number($(this).attr("data-apply"));
        openApplyModal(jobId);
    });

    // Submit Application Form
    $("#applyForm").on("submit", function (event) {
        event.preventDefault();
        const jobId = Number($("#applyJobId").val());
        const job = jobs.find(function (item) { return item.id === jobId; });
        if (!job || appliedIds.includes(jobId)) {
            closeAllModals();
            showToast(job ? "You have already applied for this job." : "This job listing is no longer available.");
            return;
        }

        const submittedAt = new Date().toISOString();
        const application = {
            jobId: job.id,
            applicationId: "JP-" + job.id + "-" + Date.now().toString(36).toUpperCase(),
            submittedAt: submittedAt,
            status: "Submitted",
            applicantName: $("#applicantName").val().trim(),
            applicantEmail: $("#applicantEmail").val().trim(),
            note: $("#applicantNote").val().trim()
        };
        const updatedApplications = applications.concat(application);
        if (!storeValue("jobpilot-applications", updatedApplications)) return;

        applications = updatedApplications;
        appliedIds.push(job.id);
        if (!storeIds("jobpilot-applied", appliedIds)) {
            showToast("Application saved; older application data could not be updated.");
        }
        $('[data-apply="' + jobId + '"]').prop("disabled", true).text("Applied");
        updateApplicationBadge();
        renderApplications();
        closeAllModals();
        $("#successJobTitle").text(job.title);
        $("#successCompany").text(job.company);
        $("#successApplicationId").text(application.applicationId);
        $("#successApplicationDate").text(formatApplicationDate(submittedAt));
        $("#applicationSuccessModal").removeAttr("hidden").css("display", "flex");
    });

    // Save / Unsave Job
    $(document).on("click", "[data-save]", function () {
        const jobId = Number($(this).attr("data-save"));
        const wasSaved = savedIds.includes(jobId);

        const updatedSavedIds = wasSaved ? savedIds.filter(function (id) {
                return id !== jobId;
            }) : savedIds.concat(jobId);

        if (!storeIds("jobpilot-saved", updatedSavedIds)) return;
        savedIds = updatedSavedIds;

        updateSavedBadge();
        showToast(wasSaved ? "Removed from saved jobs" : "Job saved!");

        if ($("#jobContainer").length && savedOnly) {
            renderJobs();
        } else {
            const $matchingButtons = $('[data-save="' + jobId + '"]');
            $matchingButtons.toggleClass("saved", !wasSaved)
                .attr("aria-pressed", String(!wasSaved))
                .text(!wasSaved ? "Saved" : "Save Job");
        }
    });

    $(document).on("click", "[data-withdraw]", function () {
        const jobId = Number($(this).attr("data-withdraw"));
        const job = jobs.find(function (item) { return item.id === jobId; });
        if (!job || !window.confirm("Withdraw your application for " + job.title + "?")) return;

        const updatedApplications = applications.filter(function (application) {
            return Number(application.jobId) !== jobId;
        });
        if (!storeValue("jobpilot-applications", updatedApplications)) return;

        applications = updatedApplications;
        appliedIds = applications.map(function (application) {
            return Number(application.jobId);
        });
        if (!storeIds("jobpilot-applied", appliedIds)) {
            showToast("Application withdrawn; older application data could not be updated.");
        } else {
            showToast("Application withdrawn.");
        }
        updateApplicationBadge();
        renderApplications();
        if ($("#jobContainer").length) renderJobs();
        if ($("#jobDetails").length) renderJobDetailsPage();
    });

    // Close modals
    $(document).on("click", "[data-close-modal]", closeAllModals);
    $(".modal-overlay").on("click", function (event) {
        if (event.target === this) {
            closeAllModals();
        }
    });
    $(document).on("keydown", function (event) {
        if (event.key === "Escape") {
            closeAllModals();
        }
    });
});
