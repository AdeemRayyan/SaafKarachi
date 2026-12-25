(() => {
    const REPORTS_KEY = "saafKarachiReports";

    // MOBILE NAVIGATION
    const menuToggle = document.querySelector("#menuToggle");
    const navLinks = document.querySelector("#navLinks");

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("open");

            menuToggle.textContent = isOpen ? "✕" : "☰";
            menuToggle.setAttribute("aria-expanded", String(isOpen));
        });

        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => {
                navLinks.classList.remove("open");
                menuToggle.textContent = "☰";
                menuToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    // TOAST NOTIFICATIONS
    let activeToastTimer;

    function showToast(message, type = "success") {
        document.querySelectorAll(".toast-message").forEach(toast => toast.remove());
        clearTimeout(activeToastTimer);

        const toast = document.createElement("div");
        toast.className = type === "error"
            ? "toast-message error"
            : "toast-message";

        toast.textContent = (type === "success" ? "✓ " : "⚠ ") + message;
        toast.setAttribute("role", "status");

        document.body.appendChild(toast);

        requestAnimationFrame(() => toast.classList.add("show"));

        activeToastTimer = setTimeout(() => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    function getReports() {
        try {
            const reports = JSON.parse(localStorage.getItem(REPORTS_KEY));
            return Array.isArray(reports) ? reports : [];
        } catch {
            return [];
        }
    }

    function saveReports(reports) {
        localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
    }

    // REPORT PAGE
    const reportForm = document.querySelector("#reportForm");

    if (reportForm) {
        const photoInput = document.querySelector("#reportPhoto");
        const uploadArea = document.querySelector(".upload-area");
        const previewImage = document.querySelector("#previewImage");
        const imagePreview = document.querySelector("#imagePreview");
        const removeImage = document.querySelector("#removeImage");
        const getLocation = document.querySelector("#getLocation");
        const locationMessage = document.querySelector("#locationMessage");
        const latitudeInput = document.querySelector("#latitude");
        const longitudeInput = document.querySelector("#longitude");
        const formMessage = document.querySelector("#formMessage");
        const submitButton = document.querySelector("#submitReport");
        const successPanel = document.querySelector("#successPanel");
        const trackingId = document.querySelector("#trackingId");
        const newReport = document.querySelector("#newReport");

        const KARACHI = [24.8607, 67.0011];
        const pickerBox = document.querySelector("#pickerMap");
        const removePin = document.querySelector("#removePin");
        const areaSelect = document.querySelector("#area");
        let picker = null;
        let pin = null;

        function setPin(lat, lng, move) {
            latitudeInput.value = lat.toFixed(6);
            longitudeInput.value = lng.toFixed(6);
            locationMessage.textContent = `Selected: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
            if (removePin) removePin.hidden = false;

            if (!picker) return;

            if (!pin) {
                pin = L.marker([lat, lng], { draggable: true }).addTo(picker);
                pin.on("dragend", () => {
                    const point = pin.getLatLng().wrap();
                    setPin(point.lat, point.lng, false);
                });
            } else {
                pin.setLatLng([lat, lng]);
            }

            if (move) picker.setView([lat, lng], 16);
        }

        function clearPin() {
            latitudeInput.value = "";
            longitudeInput.value = "";
            locationMessage.textContent = "No location selected.";
            if (removePin) removePin.hidden = true;
            if (pin) {
                pin.remove();
                pin = null;
            }
        }

        if (pickerBox && window.L) {
            picker = L.map(pickerBox).setView(KARACHI, 11);
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }).addTo(picker);
            picker.on("click", event => {
                const point = event.latlng.wrap();
                setPin(point.lat, point.lng, false);
            });
        } else if (pickerBox) {
            pickerBox.textContent = "The map could not load. You can still submit your report.";
        }

        if (removePin) removePin.addEventListener("click", clearPin);

        areaSelect.addEventListener("change", () => {
            const centres = {
                "Gulshan-e-Iqbal": [24.918, 67.097], "Gulistan-e-Johar": [24.914, 67.129],
                "North Nazimabad": [24.942, 67.045], "Nazimabad": [24.912, 67.031],
                "Korangi": [24.838, 67.132], "Landhi": [24.845, 67.205],
                "Malir": [24.893, 67.200], "Orangi Town": [24.950, 66.995],
                "Lyari": [24.868, 66.996], "Clifton": [24.813, 67.030],
                "Defence": [24.802, 67.065], "Saddar": [24.856, 67.022],
                "Gulberg": [24.933, 67.075]
            };
            if (picker && !pin && centres[areaSelect.value]) {
                picker.setView(centres[areaSelect.value], 14);
            }
        });

        const params = new URLSearchParams(window.location.search);
        const startLat = Number(params.get("lat"));
        const startLng = Number(params.get("lng"));
        if (params.has("lat") && params.has("lng") &&
            Math.abs(startLat) <= 90 && Math.abs(startLng) <= 180) {
            setPin(startLat, startLng, true);
        }

        let selectedImage = null;
        let imageUrl = null;

        function resetImage() {
            selectedImage = null;
            photoInput.value = "";
            previewImage.src = "";
            imagePreview.hidden = true;

            if (imageUrl) {
                URL.revokeObjectURL(imageUrl);
                imageUrl = null;
            }
        }

        function handleImageFile(file) {
            if (!file) return;

            const allowedTypes = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!allowedTypes.includes(file.type)) {
                formMessage.textContent = "Please select a JPG, PNG or WEBP image.";
                showToast("Invalid image format.", "error");
                resetImage();
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                formMessage.textContent = "Image must be smaller than 5 MB.";
                showToast("Image must be smaller than 5 MB.", "error");
                resetImage();
                return;
            }

            formMessage.textContent = "";
            selectedImage = file;

            if (imageUrl) URL.revokeObjectURL(imageUrl);

            imageUrl = URL.createObjectURL(file);
            previewImage.src = imageUrl;
            imagePreview.hidden = false;
        }

        function compressImage(file) {
            return new Promise((resolve, reject) => {
                const image = new Image();
                const reader = new FileReader();

                reader.onload = () => {
                    image.onload = () => {
                        const canvas = document.createElement("canvas");
                        const maxSize = 800;

                        const scale = Math.min(
                            1,
                            maxSize / Math.max(image.width, image.height)
                        );

                        canvas.width = Math.round(image.width * scale);
                        canvas.height = Math.round(image.height * scale);

                        const context = canvas.getContext("2d");

                        if (!context) {
                            reject(new Error("Image processing unavailable."));
                            return;
                        }

                        context.drawImage(
                            image,
                            0,
                            0,
                            canvas.width,
                            canvas.height
                        );

                        resolve(canvas.toDataURL("image/jpeg", 0.55));
                    };

                    image.onerror = () => reject(new Error("Image could not be processed."));
                    image.src = reader.result;
                };

                reader.onerror = () => reject(new Error("Image could not be read."));
                reader.readAsDataURL(file);
            });
        }

        if (photoInput) {
            photoInput.addEventListener("change", () => {
                handleImageFile(photoInput.files[0]);
            });
        }

        if (uploadArea) {
            ["dragenter", "dragover"].forEach(eventName => {
                uploadArea.addEventListener(eventName, event => {
                    event.preventDefault();
                });
            });

            uploadArea.addEventListener("drop", event => {
                event.preventDefault();

                const file = event.dataTransfer?.files[0];

                if (file) {
                    handleImageFile(file);
                }
            });
        }

        if (removeImage) {
            removeImage.addEventListener("click", resetImage);
        }

        if (getLocation) {
            getLocation.addEventListener("click", () => {
                if (!navigator.geolocation) {
                    locationMessage.textContent = "Location detection is not supported.";
                    showToast("Location is not supported.", "error");
                    return;
                }

                const isLocalhost = [
                    "localhost",
                    "127.0.0.1",
                    "::1"
                ].includes(window.location.hostname);

                if (!window.isSecureContext && !isLocalhost) {
                    locationMessage.textContent = "Location requires HTTPS or localhost.";
                    showToast("Open using Live Server.", "error");
                    return;
                }

                getLocation.disabled = true;
                locationMessage.textContent = "Detecting your location...";

                navigator.geolocation.getCurrentPosition(
                    position => {
                        const latitude = position.coords.latitude;
                        const longitude = position.coords.longitude;

                        setPin(latitude, longitude, true);

                        getLocation.disabled = false;
                        showToast("Location added successfully.");
                    },
                    error => {
                        let message = "Unable to detect your location.";

                        if (error.code === 1) {
                            message = "Location permission denied.";
                        } else if (error.code === 2) {
                            message = "Location is unavailable.";
                        } else if (error.code === 3) {
                            message = "Location request timed out.";
                        }

                        locationMessage.textContent = message;
                        getLocation.disabled = false;

                        showToast(message, "error");
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 15000,
                        maximumAge: 0
                    }
                );
            });
        }

        reportForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!reportForm.checkValidity()) {
                reportForm.reportValidity();
                return;
            }

            formMessage.textContent = "";
            submitButton.disabled = true;
            submitButton.textContent = "Submitting Report...";

            try {
                let imageData = null;

                if (selectedImage) {
                    imageData = await compressImage(selectedImage);
                }

                const report = {
                    id: "SK-" + Date.now().toString(36).toUpperCase(),
                    issueType: document.querySelector("#issueType").value,
                    area: document.querySelector("#area").value,
                    landmark: document.querySelector("#landmark").value.trim(),
                    description: document.querySelector("#description").value.trim(),
                    latitude: latitudeInput.value,
                    longitude: longitudeInput.value,
                    fullName: document.querySelector("#fullName").value.trim(),
                    phone: document.querySelector("#phone").value.trim(),
                    image: imageData,
                    status: "Pending",
                    createdAt: new Date().toISOString()
                };

                const reports = getReports();
                reports.push(report);
                saveReports(reports);

                trackingId.textContent = report.id;
                reportForm.hidden = true;
                successPanel.hidden = false;

                showToast("Report submitted successfully!");
                window.scrollTo({ top: 0, behavior: "smooth" });

            } catch (error) {
                console.error(error);

                const isQuota =
                    error?.name === "QuotaExceededError" || error?.code === 22;

                const message = isQuota
                    ? "Browser storage is full. Remove the photo or older demo reports."
                    : "Unable to save your report. Please try again.";

                formMessage.textContent = message;
                showToast(message, "error");

            } finally {
                submitButton.disabled = false;
                submitButton.innerHTML = "Submit Waste Report <span>→</span>";
            }
        });

        if (newReport) {
            newReport.addEventListener("click", () => {
                reportForm.reset();
                resetImage();

                clearPin();
                formMessage.textContent = "";

                successPanel.hidden = true;
                reportForm.hidden = false;
                if (picker) {
                    picker.invalidateSize();
                    picker.setView(KARACHI, 11);
                }

                window.scrollTo({ top: 0, behavior: "smooth" });
            });
        }
    }

    // ADMIN DASHBOARD
    const dashboard = document.querySelector("#adminDashboard");

    if (dashboard) {
        const tableBody = document.querySelector("#reportsTableBody");
        const emptyState = document.querySelector("#emptyState");
        const searchInput = document.querySelector("#reportSearch");
        const statusFilter = document.querySelector("#statusFilter");
        const areaFilter = document.querySelector("#areaFilter");
        const clearFilters = document.querySelector("#clearFilters");
        const reportCount = document.querySelector("#reportCount");

        const modal = document.querySelector("#reportModal");
        const closeModal = document.querySelector("#closeReportModal");

        const statuses = ["Pending", "In Progress", "Resolved"];

        let toastTimer;

        function notify(message, type = "success") {
            document.querySelectorAll(".toast-message").forEach(item => item.remove());
            clearTimeout(toastTimer);

            const toast = document.createElement("div");
            toast.className = type === "error"
                ? "toast-message error"
                : "toast-message";

            toast.textContent = (type === "success" ? "✓ " : "⚠ ") + message;

            document.body.appendChild(toast);

            requestAnimationFrame(() => toast.classList.add("show"));

            toastTimer = setTimeout(() => {
                toast.classList.remove("show");
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        }

        function escapeHTML(value) {
            return String(value ?? "").replace(/[&<>"']/g, character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            })[character]);
        }

        function getStatus(report) {
            return statuses.includes(report.status)
                ? report.status
                : "Pending";
        }

        function formatDate(value) {
            const date = new Date(value);

            if (Number.isNaN(date.getTime())) return "—";

            return date.toLocaleDateString("en-PK", {
                day: "2-digit",
                month: "short",
                year: "numeric"
            });
        }

        function updateStatistics(reports) {
            document.querySelector("#totalReports").textContent = reports.length;

            document.querySelector("#pendingReports").textContent =
                reports.filter(report => getStatus(report) === "Pending").length;

            document.querySelector("#progressReports").textContent =
                reports.filter(report => getStatus(report) === "In Progress").length;

            document.querySelector("#resolvedReports").textContent =
                reports.filter(report => getStatus(report) === "Resolved").length;
        }

        function updateAreaOptions(reports) {
            const previousArea = areaFilter.value;

            const areas = [...new Set(
                reports
                    .map(report => String(report.area || "").trim())
                    .filter(Boolean)
            )].sort();

            areaFilter.innerHTML = '<option value="all">All Areas</option>';

            areas.forEach(area => {
                const option = document.createElement("option");
                option.value = area;
                option.textContent = area;
                areaFilter.appendChild(option);
            });

            areaFilter.value = areas.includes(previousArea)
                ? previousArea
                : "all";
        }

        function renderReports() {
            const reports = getReports();

            updateStatistics(reports);
            updateAreaOptions(reports);

            const query = searchInput.value.toLowerCase().trim();
            const selectedStatus = statusFilter.value;
            const selectedArea = areaFilter.value;

            const filteredReports = reports.filter(report => {
                const searchable = [
                    report.id,
                    report.issueType,
                    report.area,
                    report.landmark,
                    report.description
                ].join(" ").toLowerCase();

                return searchable.includes(query) &&
                    (selectedStatus === "all" || getStatus(report) === selectedStatus) &&
                    (selectedArea === "all" || report.area === selectedArea);
            });

            reportCount.textContent =
                `${filteredReports.length} of ${reports.length} Reports`;

            emptyState.hidden = filteredReports.length > 0;

            tableBody.innerHTML = filteredReports.map(report => {
                const id = escapeHTML(report.id || "—");
                const issue = escapeHTML(report.issueType || "Other");
                const area = escapeHTML(report.area || "Not provided");
                const landmark = escapeHTML(report.landmark || "");
                const date = escapeHTML(formatDate(report.createdAt));
                const status = getStatus(report);

                const options = statuses.map(item => `
                    <option value="${item}" ${item === status ? "selected" : ""}>
                        ${item}
                    </option>
                `).join("");

                return `
                    <tr>
                        <td class="report-id-cell">${id}</td>
                        <td class="issue-cell"><strong>${issue}</strong></td>
                        <td class="location-cell">
                            ${area}
                            ${landmark ? `<br>${landmark}` : ""}
                        </td>
                        <td class="date-cell">${date}</td>
                        <td>
                            <select class="table-status" data-status-id="${id}"
                                aria-label="Change report status">
                                ${options}
                            </select>
                        </td>
                        <td>
                            <div class="table-actions">
                                <button type="button" class="table-action-btn"
                                    data-action="view" data-id="${id}">View</button>
                                <button type="button" class="table-action-btn delete"
                                    data-action="delete" data-id="${id}">Delete</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join("");
        }

        function openReportDetails(report) {
            document.querySelector("#detailId").textContent = report.id || "—";
            document.querySelector("#detailStatus").textContent = getStatus(report);
            document.querySelector("#detailIssue").textContent = report.issueType || "Other";
            document.querySelector("#detailArea").textContent = report.area || "Not provided";
            document.querySelector("#detailLandmark").textContent = report.landmark || "Not provided";
            document.querySelector("#detailDate").textContent = formatDate(report.createdAt);
            document.querySelector("#detailName").textContent = report.fullName || "Not provided";
            document.querySelector("#detailPhone").textContent = report.phone || "Not provided";
            document.querySelector("#detailDescription").textContent =
                report.description || "No description provided.";

            const photoContainer = document.querySelector("#modalPhotoContainer");
            const photo = document.querySelector("#modalPhoto");

            const validImage = typeof report.image === "string" &&
                /^data:image\/(jpeg|png|webp);base64,/i.test(report.image);

            if (validImage) {
                photo.src = report.image;
                photoContainer.hidden = false;
            } else {
                photo.removeAttribute("src");
                photoContainer.hidden = true;
            }

            const coordinatesContainer =
                document.querySelector("#detailCoordinatesContainer");

            if (
                report.latitude !== "" &&
                report.longitude !== "" &&
                Number.isFinite(Number(report.latitude)) &&
                Number.isFinite(Number(report.longitude))
            ) {
                document.querySelector("#detailCoordinates").textContent =
                    `${report.latitude}, ${report.longitude}`;

                coordinatesContainer.hidden = false;
            } else {
                coordinatesContainer.hidden = true;
            }

            modal.hidden = false;
            document.body.style.overflow = "hidden";
            closeModal.focus();
        }

        function closeReportDetails() {
            modal.hidden = true;
            document.body.style.overflow = "";
        }

        searchInput.addEventListener("input", renderReports);
        statusFilter.addEventListener("change", renderReports);
        areaFilter.addEventListener("change", renderReports);

        clearFilters.addEventListener("click", () => {
            searchInput.value = "";
            statusFilter.value = "all";
            areaFilter.value = "all";
            renderReports();
        });

        tableBody.addEventListener("change", event => {
            const select = event.target.closest("[data-status-id]");
            if (!select) return;

            const reportId = select.dataset.statusId;
            const newStatus = select.value;

            if (!statuses.includes(newStatus)) return;

            const reports = getReports();
            const report = reports.find(item => String(item.id) === reportId);

            if (!report) return;

            report.status = newStatus;
            report.updatedAt = new Date().toISOString();

            try {
                saveReports(reports);
                renderReports();
                notify("Report status updated successfully!");
            } catch (error) {
                console.error(error);
                notify("Unable to update report.", "error");
            }
        });

        tableBody.addEventListener("click", event => {
            const button = event.target.closest("[data-action]");
            if (!button) return;

            const reportId = button.dataset.id;
            const action = button.dataset.action;

            const reports = getReports();
            const report = reports.find(item => String(item.id) === reportId);

            if (!report) return;

            if (action === "view") {
                openReportDetails(report);
            }

            if (action === "delete") {
                if (!confirm("Are you sure you want to delete this report?")) return;

                try {
                    saveReports(reports.filter(item => String(item.id) !== reportId));
                    renderReports();
                    notify("Report deleted successfully!");
                } catch (error) {
                    console.error(error);
                    notify("Unable to delete report.", "error");
                }
            }
        });

        closeModal.addEventListener("click", closeReportDetails);

        modal.addEventListener("click", event => {
            if (event.target === modal) closeReportDetails();
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !modal.hidden) {
                closeReportDetails();
            }
        });

        window.addEventListener("storage", event => {
            if (event.key === REPORTS_KEY || event.key === null) renderReports();
        });
        window.addEventListener("pageshow", renderReports);

        renderReports();
    }
})();

(() => {
    const mapBox = document.querySelector("#wasteMap");
    if (!mapBox) return;

    const REPORTS_KEY = "saafKarachiReports";
    const KARACHI = [24.8607, 67.0011];
    const AREAS = {
        "Gulshan-e-Iqbal": [24.918, 67.097],
        "Gulistan-e-Johar": [24.914, 67.129],
        "North Nazimabad": [24.942, 67.045],
        "Nazimabad": [24.912, 67.031],
        "Korangi": [24.838, 67.132],
        "Landhi": [24.845, 67.205],
        "Malir": [24.893, 67.200],
        "Orangi Town": [24.950, 66.995],
        "Lyari": [24.868, 66.996],
        "Clifton": [24.813, 67.030],
        "Defence": [24.802, 67.065],
        "Saddar": [24.856, 67.022],
        "Gulberg": [24.933, 67.075]
    };
    const STATUS = {
        "Pending": { name: "pending", color: "#e59b24" },
        "In Progress": { name: "progress", color: "#2878d0" },
        "Resolved": { name: "resolved", color: "#15965d" }
    };

    const list = document.querySelector("#mapReportList");
    const emptyState = document.querySelector("#mapEmptyState");
    const refreshButton = document.querySelector("#refreshMap");
    let map = null;
    let markers = null;

    if (window.L) {
        map = L.map(mapBox).setView(KARACHI, 11);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        markers = L.layerGroup().addTo(map);
        map.on("click", event => {
            const point = event.latlng.wrap();
            const link = document.createElement("a");
            link.href = `report.html?lat=${point.lat.toFixed(6)}&lng=${point.lng.toFixed(6)}`;
            link.textContent = "Report waste here →";
            L.popup().setLatLng(event.latlng).setContent(link).openOn(map);
        });
        setTimeout(() => map.invalidateSize(), 200);
    } else {
        mapBox.classList.add("map-unavailable");
        mapBox.textContent = "The map could not load. Check your internet connection and reload.";
    }

    function getReports() {
        try {
            const saved = JSON.parse(localStorage.getItem(REPORTS_KEY));
            return Array.isArray(saved) ? saved.filter(Boolean) : [];
        } catch {
            return [];
        }
    }

    function getStatus(report) {
        return Object.prototype.hasOwnProperty.call(STATUS, report.status) ? report.status : "Pending";
    }

    function getPosition(report, index) {
        const lat = Number(report.latitude);
        const lng = Number(report.longitude);

        if (report.latitude && report.longitude && Number.isFinite(lat) && Number.isFinite(lng) &&
            Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
            return { point: [lat, lng], exact: true };
        }

        const centre = AREAS[report.area];
        if (!centre) return null;

        const angle = index * 2.4;
        const radius = 0.002 + (index % 5) * 0.001;
        return {
            point: [centre[0] + Math.sin(angle) * radius, centre[1] + Math.cos(angle) * radius],
            exact: false
        };
    }

    function addText(parent, tag, text) {
        const element = document.createElement(tag);
        element.textContent = text;
        parent.appendChild(element);
    }

    function describe(parent, report, position) {
        addText(parent, "strong", report.issueType || "Waste Report");
        addText(parent, "span", [report.area, report.landmark].filter(Boolean).join(", ") || "Area not provided");
        addText(parent, "span", (report.id || "No ID") + " · " + getStatus(report));
        addText(parent, "span", !position ? "No location available" :
            position.exact ? "Exact GPS location" : "Approximate area location");
    }

    function setText(selector, value) {
        document.querySelector(selector).textContent = value;
    }

    function render(moveMap) {
        const reports = getReports();
        const count = status => reports.filter(report => getStatus(report) === status).length;
        const points = [];

        setText("#mapTotalReports", reports.length);
        setText("#mapPendingReports", count("Pending"));
        setText("#mapProgressReports", count("In Progress"));
        setText("#mapResolvedReports", count("Resolved"));
        setText("#mapReportCount", reports.length + (reports.length === 1 ? " report" : " reports"));

        list.replaceChildren();
        if (markers) markers.clearLayers();
        emptyState.hidden = reports.length > 0;

        reports.map((report, index) => ({ report, position: getPosition(report, index) }))
            .reverse()
            .forEach(({ report, position }) => {
                const style = STATUS[getStatus(report)];
                let marker = null;

                if (map && position) {
                    const popup = document.createElement("div");
                    popup.className = "map-popup";
                    describe(popup, report, position);

                    marker = L.circleMarker(position.point, {
                        radius: 9,
                        color: position.exact ? "#ffffff" : style.color,
                        dashArray: position.exact ? null : "3",
                        weight: 2,
                        fillColor: style.color,
                        fillOpacity: position.exact ? 1 : 0.6
                    }).bindPopup(popup).addTo(markers);
                    points.push(position.point);
                }

                const item = document.createElement("button");
                item.type = "button";
                item.className = "map-report-item " + style.name;
                describe(item, report, position);
                item.disabled = !marker;

                if (marker) {
                    item.addEventListener("click", () => {
                        map.setView(position.point, 15);
                        marker.openPopup();
                        mapBox.scrollIntoView({ behavior: "smooth", block: "center" });
                    });
                }

                list.appendChild(item);
            });

        if (map && moveMap) {
            map.invalidateSize();
            if (points.length) {
                map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
            } else {
                map.setView(KARACHI, 11);
            }
        }
    }

    let resetTimer;

    refreshButton.addEventListener("click", () => {
        render(true);
        refreshButton.textContent = "✓ Updated";
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => refreshButton.textContent = "↻ Refresh", 1500);
    });

    window.addEventListener("storage", event => {
        if (event.key === REPORTS_KEY || event.key === null) render(false);
    });

    window.addEventListener("pageshow", event => {
        if (event.persisted) render(true);
    });

    render(true);
})();


(() => {

    const requestsPage = document.querySelector(".requests-page");

    if (!requestsPage) return;

    const REPORTS_KEY = "saafKarachiReports";

    const searchInput = document.querySelector("#requestSearch");
    const statusFilter = document.querySelector("#requestStatusFilter");
    const issueFilter = document.querySelector("#requestIssueFilter");

    const clearButton = document.querySelector("#clearRequestFilters");
    const refreshButton = document.querySelector("#refreshRequests");

    const tableBody = document.querySelector("#requestsTableBody");
    const emptyState = document.querySelector("#requestsEmpty");
    const resultCount = document.querySelector("#requestsResultCount");

    const totalElement = document.querySelector("#requestsTotal");
    const pendingElement = document.querySelector("#requestsPending");
    const progressElement = document.querySelector("#requestsProgress");
    const resolvedElement = document.querySelector("#requestsResolved");

    const modal = document.querySelector("#requestModal");
    const closeModalButton = document.querySelector("#closeRequestModal");
    const doneButton = document.querySelector("#requestModalDone");

    let allReports = [];

    function getReports() {

        try {
            const reports = JSON.parse(localStorage.getItem(REPORTS_KEY));
            return Array.isArray(reports) ? reports : [];
        } catch (error) {
            console.error("Unable to load requests:", error);
            return [];
        }

    }

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    }

    function getStatusClass(status) {

        const value = String(status || "").toLowerCase();

        if (value.includes("progress")) return "progress";
        if (value.includes("resolved")) return "resolved";

        return "pending";

    }

    function formatDate(dateValue) {

        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-PK", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });

    }

    function updateStatistics() {

        totalElement.textContent = allReports.length;

        pendingElement.textContent = allReports.filter(
            report => getStatusClass(report.status) === "pending"
        ).length;

        progressElement.textContent = allReports.filter(
            report => getStatusClass(report.status) === "progress"
        ).length;

        resolvedElement.textContent = allReports.filter(
            report => getStatusClass(report.status) === "resolved"
        ).length;

    }

    function getFilteredReports() {

        const searchValue = searchInput.value.trim().toLowerCase();
        const selectedStatus = statusFilter.value.toLowerCase();
        const selectedIssue = issueFilter.value.toLowerCase();

        return allReports.filter(report => {

            const id = String(report.id || "").toLowerCase();
            const area = String(report.area || "").toLowerCase();
            const landmark = String(report.landmark || "").toLowerCase();
            const issue = String(report.issueType || "").toLowerCase();
            const status = String(report.status || "Pending").toLowerCase();

            const matchesSearch =
                id.includes(searchValue) ||
                area.includes(searchValue) ||
                landmark.includes(searchValue);

            const matchesStatus =
                selectedStatus === "all" || status === selectedStatus;

            const matchesIssue =
                selectedIssue === "all" || issue === selectedIssue;

            return matchesSearch && matchesStatus && matchesIssue;

        });

    }

    function renderRequests() {

        const filteredReports = getFilteredReports();

        resultCount.textContent =
            `Showing ${filteredReports.length} of ${allReports.length} reports`;

        if (filteredReports.length === 0) {
            tableBody.innerHTML = "";
            emptyState.style.display = "block";
            return;
        }

        emptyState.style.display = "none";

        tableBody.innerHTML = filteredReports.map(report => {

            const status = getStatusClass(report.status);
            const originalIndex = allReports.indexOf(report);

            return `
                <tr>
                    <td class="request-id">
                        ${escapeHTML(report.id || "N/A")}
                    </td>
                    <td>${escapeHTML(report.issueType || "Other")}</td>
                    <td>${escapeHTML(report.area || "Not provided")}</td>
                    <td>${escapeHTML(formatDate(report.createdAt))}</td>
                    <td>
                        <span class="request-status ${status}">
                            ${escapeHTML(report.status || "Pending")}
                        </span>
                    </td>
                    <td>
                        <button
                            type="button"
                            class="request-view-btn"
                            data-report-index="${originalIndex}"
                        >
                            View Details
                        </button>
                    </td>
                </tr>
            `;

        }).join("");

        tableBody.querySelectorAll("[data-report-index]").forEach(button => {

            button.addEventListener("click", () => {

                const report = allReports[
                    Number(button.dataset.reportIndex)
                ];

                if (report) showReportDetails(report);

            });

        });

    }

    function showReportDetails(report) {

        document.querySelector("#requestDetailId").textContent =
            report.id || "N/A";

        document.querySelector("#requestDetailStatus").textContent =
            report.status || "Pending";

        document.querySelector("#requestDetailIssue").textContent =
            report.issueType || "Other";

        document.querySelector("#requestDetailArea").textContent =
            report.area || "Not provided";

        document.querySelector("#requestDetailLandmark").textContent =
            report.landmark || "Not provided";

        document.querySelector("#requestDetailDate").textContent =
            formatDate(report.createdAt);

        document.querySelector("#requestDetailDescription").textContent =
            report.description || "No description provided.";

        const photoSection = document.querySelector("#requestPhotoSection");
        const photo = document.querySelector("#requestDetailPhoto");

        if (
            typeof report.image === "string" &&
            report.image.startsWith("data:image/")
        ) {
            photo.src = report.image;
            photo.style.display = "block";
            photoSection.style.display = "block";
        } else {
            photo.removeAttribute("src");
            photo.style.display = "none";
            photoSection.style.display = "none";
        }

        modal.classList.add("show");
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";

    }

    function closeModal() {

        modal.classList.remove("show");
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";

    }

    closeModalButton.addEventListener("click", closeModal);
    doneButton.addEventListener("click", closeModal);

    modal.addEventListener("click", event => {

        if (event.target === modal) closeModal();

    });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && modal.classList.contains("show")) {
            closeModal();
        }

    });

    searchInput.addEventListener("input", renderRequests);
    statusFilter.addEventListener("change", renderRequests);
    issueFilter.addEventListener("change", renderRequests);

    clearButton.addEventListener("click", () => {

        searchInput.value = "";
        statusFilter.value = "all";
        issueFilter.value = "all";

        renderRequests();

    });

    refreshButton.addEventListener("click", loadRequests);

    function loadRequests() {

        allReports = getReports();

        updateStatistics();
        renderRequests();

    }

    loadRequests();

})();

(() => {
    const loginSection = document.querySelector("#adminLoginSection");
    if (!loginSection) return;

    const ADMIN_AUTH_KEY = "saafKarachiAdminLoggedIn";
    const ADMIN_USER = "admin";     // Change username here
    const ADMIN_PASS = "admin123";  // Change password here

    const adminHeader = document.querySelector(".admin-header");
    const adminContent = document.querySelector(".admin-content");
    const loginForm = document.querySelector("#adminLoginForm");
    const loginUser = document.querySelector("#adminUsername");
    const loginPass = document.querySelector("#adminPassword");
    const loginError = document.querySelector("#adminLoginError");
    const logoutBtn = document.querySelector("#adminLogoutBtn");

    function isLoggedIn() {
        return sessionStorage.getItem(ADMIN_AUTH_KEY) === "true";
    }

    function updateView() {
        const loggedIn = isLoggedIn();
        loginSection.hidden = loggedIn;
        if (adminHeader) adminHeader.hidden = !loggedIn;
        if (adminContent) adminContent.hidden = !loggedIn;
    }

    loginForm.addEventListener("submit", event => {
        event.preventDefault();

        if (loginUser.value.trim() === ADMIN_USER && loginPass.value === ADMIN_PASS) {
            sessionStorage.setItem(ADMIN_AUTH_KEY, "true");
            loginError.hidden = true;
            loginForm.reset();
            updateView();
        } else {
            loginError.textContent = "Wrong username or password.";
            loginError.hidden = false;
            loginPass.value = "";
            loginPass.focus();
        }
    });

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            sessionStorage.removeItem(ADMIN_AUTH_KEY);
            updateView();
        });
    }

    window.addEventListener("pageshow", updateView);
    updateView();
})();

(() => {
    const loginModal = document.querySelector("#loginModal");
    if (!loginModal) return;

    const ADMIN_AUTH_KEY = "saafKarachiAdminLoggedIn";
    const USER_AUTH_KEY = "saafKarachiUser";
    const USERS_KEY = "saafKarachiUsers";

    // Demo login credentials
    const ADMIN_USER = "admin";
    const ADMIN_PASS = "admin123";
    const DEMO_USER_EMAIL = "user@saafkarachi.pk";
    const DEMO_USER_PASS = "user123";

    const openUserLogin = document.querySelector("#openUserLogin");
    const openAdminLogin = document.querySelector("#openAdminLogin");
    const closeLoginModal = document.querySelector("#closeLoginModal");

    const navAuthButtons = document.querySelector("#navAuthButtons");
    const navUserMenu = document.querySelector("#navUserMenu");
    const navRoleLabel = document.querySelector("#navRoleLabel");
    const navLogoutBtn = document.querySelector("#navLogoutBtn");

    const tabUserLogin = document.querySelector("#tabUserLogin");
    const tabAdminLogin = document.querySelector("#tabAdminLogin");

    const userAuthForm = document.querySelector("#userAuthForm");
    const userNameGroup = document.querySelector("#userNameGroup");
    const userFullName = document.querySelector("#userFullName");
    const userEmail = document.querySelector("#userEmail");
    const userPassword = document.querySelector("#userPassword");
    const userAuthError = document.querySelector("#userAuthError");
    const userAuthSubmit = document.querySelector("#userAuthSubmit");
    const userAuthToggleText = document.querySelector("#userAuthToggleText");
    const userAuthToggleBtn = document.querySelector("#userAuthToggleBtn");

    const modalAdminForm = document.querySelector("#modalAdminForm");
    const modalAdminUsername = document.querySelector("#modalAdminUsername");
    const modalAdminPassword = document.querySelector("#modalAdminPassword");
    const modalAdminError = document.querySelector("#modalAdminError");

    let isSignUp = false;

    function getUsers() {
        try {
            const users = JSON.parse(localStorage.getItem(USERS_KEY));
            return Array.isArray(users) ? users : [];
        } catch {
            return [];
        }
    }

    function saveUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function getCurrentUser() {
        try {
            return JSON.parse(sessionStorage.getItem(USER_AUTH_KEY));
        } catch {
            return null;
        }
    }

    function isAdminLoggedIn() {
        return sessionStorage.getItem(ADMIN_AUTH_KEY) === "true";
    }

    function updateNavAuth() {
        const admin = isAdminLoggedIn();
        const user = getCurrentUser();

        if (admin) {
            navAuthButtons.hidden = true;
            navUserMenu.hidden = false;
            navRoleLabel.textContent = "Admin";
        } else if (user && user.name) {
            const firstName = user.name.trim().split(/\s+/)[0];
            navAuthButtons.hidden = true;
            navUserMenu.hidden = false;
            navRoleLabel.textContent = `Hi, ${firstName}`;
        } else {
            navAuthButtons.hidden = false;
            navUserMenu.hidden = true;
        }
    }

    function setUserMode(signUp) {
        isSignUp = signUp;
        userNameGroup.hidden = !signUp;
        userFullName.required = signUp;
        userAuthSubmit.textContent = signUp ? "Create Account →" : "Login as User →";
        userAuthToggleText.textContent = signUp
            ? "Already have an account?"
            : "New user?";
        userAuthToggleBtn.textContent = signUp ? "Login here" : "Create account";
        userAuthError.hidden = true;
    }

    function switchTab(role) {
        const showAdmin = role === "admin";
        tabUserLogin.classList.toggle("active", !showAdmin);
        tabAdminLogin.classList.toggle("active", showAdmin);
        userAuthForm.hidden = showAdmin;
        modalAdminForm.hidden = !showAdmin;
        userAuthError.hidden = true;
        modalAdminError.hidden = true;

        if (!showAdmin) setUserMode(false);
    }

    function openModal(role) {
        switchTab(role);
        loginModal.hidden = false;
        document.body.style.overflow = "hidden";
    }

    function closeModal() {
        loginModal.hidden = true;
        document.body.style.overflow = "";
    }

    openUserLogin.addEventListener("click", () => openModal("user"));
    openAdminLogin.addEventListener("click", () => openModal("admin"));
    closeLoginModal.addEventListener("click", closeModal);

    loginModal.addEventListener("click", event => {
        if (event.target === loginModal) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !loginModal.hidden) closeModal();
    });

    tabUserLogin.addEventListener("click", () => switchTab("user"));
    tabAdminLogin.addEventListener("click", () => switchTab("admin"));
    userAuthToggleBtn.addEventListener("click", () => setUserMode(!isSignUp));

  
    userAuthForm.addEventListener("submit", event => {
        event.preventDefault();

            const loggedInUser = sessionStorage.getItem("saafKarachiUser");

  

        const email = userEmail.value.trim().toLowerCase();
        const password = userPassword.value;
        const users = getUsers();

        if (isSignUp) {
            const name = userFullName.value.trim();

            if (!name) {
                userAuthError.textContent = "Please enter your full name.";
                userAuthError.hidden = false;
                return;
            }

            if (email === DEMO_USER_EMAIL || users.some(u => u.email === email)) {
                userAuthError.textContent = "An account with this email already exists. Please login.";
                userAuthError.hidden = false;
                return;
            }

            const newUser = { name, email, password };
            users.push(newUser);
            saveUsers(users);

            sessionStorage.removeItem(ADMIN_AUTH_KEY);
            sessionStorage.setItem(USER_AUTH_KEY, JSON.stringify({ name, email }));
            userAuthForm.reset();
            closeModal();
            updateNavAuth();
            return;
        }

        let matchedUser = null;

        if (email === DEMO_USER_EMAIL && password === DEMO_USER_PASS) {
            matchedUser = { name: "Citizen User", email };
        } else {
            const found = users.find(u => u.email === email && u.password === password);
            if (found) matchedUser = { name: found.name, email: found.email };
        }

        if (matchedUser) {
            sessionStorage.removeItem(ADMIN_AUTH_KEY);
            sessionStorage.setItem(USER_AUTH_KEY, JSON.stringify(matchedUser));
            userAuthError.hidden = true;
            userAuthForm.reset();
            closeModal();
            updateNavAuth();
        } else {
            userAuthError.textContent = "Wrong email or password.";
            userAuthError.hidden = false;
            userPassword.value = "";
            userPassword.focus();
        }
    });

    // Admin Login (redirects straight to Admin Dashboard)
    modalAdminForm.addEventListener("submit", event => {
        event.preventDefault();

        if (
            modalAdminUsername.value.trim() === ADMIN_USER &&
            modalAdminPassword.value === ADMIN_PASS
        ) {
            sessionStorage.removeItem(USER_AUTH_KEY);
            sessionStorage.setItem(ADMIN_AUTH_KEY, "true");
            modalAdminError.hidden = true;
            modalAdminForm.reset();
            closeModal();
            updateNavAuth();

            const inPages = window.location.pathname.includes("/pages/");
            window.location.href = inPages ? "admin.html" : "pages/admin.html";
        } else {
            modalAdminError.textContent = "Wrong admin username or password.";
            modalAdminError.hidden = false;
            modalAdminPassword.value = "";
            modalAdminPassword.focus();
        }
    });

    // Logout
    navLogoutBtn.addEventListener("click", () => {
        sessionStorage.removeItem(USER_AUTH_KEY);
        sessionStorage.removeItem(ADMIN_AUTH_KEY);
        updateNavAuth();
    });

    window.addEventListener("pageshow", updateNavAuth);
    updateNavAuth();
})();
(() => {
    const aiImage = document.querySelector("#aiImage");

    if (!aiImage) return;

    const aiPreview = document.querySelector("#aiPreview");
    const aiPreviewImage = document.querySelector("#aiPreviewImage");
    const aiRemoveImage = document.querySelector("#aiRemoveImage");
    const aiAnalyzeBtn = document.querySelector("#aiAnalyzeBtn");
    const aiMessage = document.querySelector("#aiMessage");
    const aiResultCard = document.querySelector("#aiResultCard");
    const aiResult = document.querySelector("#aiResult");

    let selectedFile = null;

    aiImage.addEventListener("change", () => {
        const file = aiImage.files[0];

        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(file.type)) {
            aiMessage.textContent = "Please select a JPG, PNG or WEBP image.";
            aiImage.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            aiMessage.textContent = "Image size must be less than 5MB.";
            aiImage.value = "";
            return;
        }

        selectedFile = file;

        aiPreviewImage.src = URL.createObjectURL(file);
        aiPreview.hidden = false;
        aiAnalyzeBtn.disabled = false;
        aiMessage.textContent = "";
        aiResultCard.hidden = true;
    });

    aiRemoveImage.addEventListener("click", () => {
        selectedFile = null;
        aiImage.value = "";
        aiPreviewImage.removeAttribute("src");
        aiPreview.hidden = true;
        aiAnalyzeBtn.disabled = true;
        aiMessage.textContent = "";
        aiResultCard.hidden = true;
    });

    aiAnalyzeBtn.addEventListener("click", async () => {
        if (!selectedFile) return;

        aiAnalyzeBtn.disabled = true;
        aiAnalyzeBtn.textContent = "Analyzing Image...";
        aiMessage.textContent = "Gemini AI is analyzing your image...";
        aiResultCard.hidden = true;

        try {
            const formData = new FormData();
            formData.append("image", selectedFile);

            const response = await fetch("/api/analyze-waste", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Image analysis failed.");
            }

            aiResult.textContent = "";

            const result = document.createElement("div");
            result.className = "ai-result-content";
            result.textContent = data.analysis || "No analysis was returned.";

            aiResult.appendChild(result);
            aiResultCard.hidden = false;
            aiMessage.textContent = "Analysis completed successfully.";

        } catch (error) {
            aiMessage.textContent = error.message || "Something went wrong. Please try again.";
        } finally {
            aiAnalyzeBtn.disabled = !selectedFile;
            aiAnalyzeBtn.textContent = "Analyze with AI";
        }
    });
})();



(() => {
    const requestPage = document.querySelector(".request-page");

    if (!requestPage) return;

    const REPORTS_KEY = "saafKarachiReports";

    const searchInput = document.querySelector("#requestSearch");
    const statusFilter = document.querySelector("#requestStatusFilter");
    const issueFilter = document.querySelector("#requestIssueFilter");
    const clearButton = document.querySelector("#clearRequestFilters");
    const refreshButton = document.querySelector("#refreshRequests");

    const tableBody = document.querySelector("#requestsTableBody");
    const emptyState = document.querySelector("#requestsEmpty");
    const resultCount = document.querySelector("#requestsResultCount");

    const totalElement = document.querySelector("#requestsTotal");
    const pendingElement = document.querySelector("#requestsPending");
    const progressElement = document.querySelector("#requestsProgress");
    const resolvedElement = document.querySelector("#requestsResolved");

    const modal = document.querySelector("#requestModal");
    const closeModal = document.querySelector("#closeRequestModal");
    const doneButton = document.querySelector("#requestModalDone");

    const detailId = document.querySelector("#requestDetailId");
    const detailStatus = document.querySelector("#requestDetailStatus");
    const detailIssue = document.querySelector("#requestDetailIssue");
    const detailArea = document.querySelector("#requestDetailArea");
    const detailLandmark = document.querySelector("#requestDetailLandmark");
    const detailDate = document.querySelector("#requestDetailDate");
    const detailDescription = document.querySelector("#requestDetailDescription");
    const photoSection = document.querySelector("#requestPhotoSection");
    const detailPhoto = document.querySelector("#requestDetailPhoto");

    let reports = [];

    const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);

    const getReports = () => {
        try {
            const savedReports = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
            return Array.isArray(savedReports) ? savedReports : [];
        } catch {
            return [];
        }
    };

    const formatDate = date => {
        if (!date) return "Not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "Not available";

        return parsedDate.toLocaleString();
    };

    const getStatusClass = status => {
        const value = String(status || "Pending").toLowerCase();

        if (value === "resolved") return "resolved";
        if (value === "in progress") return "progress";

        return "pending";
    };

    const updateStatistics = () => {
        const total = reports.length;
        const pending = reports.filter(report => report.status === "Pending").length;
        const progress = reports.filter(report => report.status === "In Progress").length;
        const resolved = reports.filter(report => report.status === "Resolved").length;

        if (totalElement) totalElement.textContent = total;
        if (pendingElement) pendingElement.textContent = pending;
        if (progressElement) progressElement.textContent = progress;
        if (resolvedElement) resolvedElement.textContent = resolved;
    };

    const renderReports = () => {
        const searchTerm = (searchInput?.value || "").trim().toLowerCase();
        const selectedStatus = statusFilter?.value || "all";
        const selectedIssue = issueFilter?.value || "all";

        const filteredReports = reports.filter(report => {
            const searchableText = [
                report.id,
                report.issueType,
                report.area,
                report.landmark,
                report.description
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesStatus =
                selectedStatus === "all" ||
                String(report.status || "Pending").toLowerCase() === selectedStatus.toLowerCase();

            const matchesIssue =
                selectedIssue === "all" ||
                String(report.issueType || "").toLowerCase() === selectedIssue.toLowerCase();

            return matchesSearch && matchesStatus && matchesIssue;
        });

        if (resultCount) {
            resultCount.textContent = filteredReports.length;
        }

        if (tableBody) {
            tableBody.innerHTML = filteredReports.map(report => {
                const status = report.status || "Pending";
                const statusClass = getStatusClass(status);

                return `
                    <tr>
                        <td class="request-id">${escapeHTML(report.id || "N/A")}</td>
                        <td>${escapeHTML(report.issueType || "Not specified")}</td>
                        <td>${escapeHTML(report.area || "Not specified")}</td>
                        <td>${escapeHTML(formatDate(report.createdAt))}</td>
                        <td>
                            <span class="request-status ${statusClass}">
                                ${escapeHTML(status)}
                            </span>
                        </td>
                        <td>
                            <button class="request-view-btn" data-report-id="${escapeHTML(report.id)}" type="button">
                                View Details
                            </button>
                        </td>
                    </tr>
                `;
            }).join("");
        }

        if (emptyState) {
            emptyState.hidden = filteredReports.length > 0;
        }

        if (tableBody) {
            tableBody.closest(".request-table-wrapper")?.classList.toggle("request-no-results", filteredReports.length === 0);
        }
    };

    const refreshReports = () => {
        reports = getReports();
        updateStatistics();
        renderReports();
    };

    const openDetails = reportId => {
        const report = reports.find(item => String(item.id) === String(reportId));

        if (!report || !modal) return;

        if (detailId) detailId.textContent = report.id || "N/A";
        if (detailStatus) {
            detailStatus.textContent = report.status || "Pending";
            detailStatus.className = `request-status ${getStatusClass(report.status)}`;
        }
        if (detailIssue) detailIssue.textContent = report.issueType || "Not specified";
        if (detailArea) detailArea.textContent = report.area || "Not specified";
        if (detailLandmark) detailLandmark.textContent = report.landmark || "Not specified";
        if (detailDate) detailDate.textContent = formatDate(report.createdAt);
        if (detailDescription) detailDescription.textContent = report.description || "No description provided.";

        if (photoSection && detailPhoto) {
            if (report.image) {
                detailPhoto.src = report.image;
                photoSection.hidden = false;
            } else {
                detailPhoto.removeAttribute("src");
                photoSection.hidden = true;
            }
        }

        modal.hidden = false;
        modal.classList.add("active");
        document.body.style.overflow = "hidden";
    };

    const closeDetails = () => {
        if (!modal) return;

        modal.hidden = true;
        modal.classList.remove("active");
        document.body.style.overflow = "";
    };

    searchInput?.addEventListener("input", renderReports);
    statusFilter?.addEventListener("change", renderReports);
    issueFilter?.addEventListener("change", renderReports);

    clearButton?.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (statusFilter) statusFilter.value = "all";
        if (issueFilter) issueFilter.value = "all";

        renderReports();
    });

    refreshButton?.addEventListener("click", () => {
        refreshReports();
    });

    tableBody?.addEventListener("click", event => {
        const viewButton = event.target.closest(".request-view-btn");

        if (!viewButton) return;

        openDetails(viewButton.dataset.reportId);
    });

    closeModal?.addEventListener("click", closeDetails);
    doneButton?.addEventListener("click", closeDetails);

    modal?.addEventListener("click", event => {
        if (event.target === modal) closeDetails();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && modal && !modal.hidden) {
            closeDetails();
        }
    });

    window.addEventListener("storage", event => {
        if (event.key === REPORTS_KEY) {
            refreshReports();
        }
    });

    window.addEventListener("focus", refreshReports);

    refreshReports();
})();
