      // Global variables for calendar data
      let calendarData = {
        bookings: [],
        enquiries: [],
        blockedDates: [],
      };
      let selectedDate = null;

      // Helper function to format dates
      function formatDate(dateString) {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      // Helper function to format dates for input fields (YYYY-MM-DD)
      function formatDateForInput(dateString) {
        if (!dateString) return "";
        const date = new Date(dateString);
        return date.toISOString().split("T")[0];
      }

      // Helper function to show error messages
      function showError(elementId, message) {
        const element = document.getElementById(elementId);
        element.textContent = message;
        element.classList.remove("hidden");
      }

      // Helper function to hide error messages
      function hideError(elementId) {
        const element = document.getElementById(elementId);
        element.classList.add("hidden");
      }

      // Helper function to show success messages
      function showSuccess(elementId, message) {
        const element = document.getElementById(elementId);
        element.textContent = message;
        element.classList.remove("hidden");

        // Auto-hide after 5 seconds
        setTimeout(() => {
          element.classList.add("hidden");
        }, 5000);
      }

      // Show custom popup
      function showPopup(
        title,
        message,
        isConfirmation = false,
        confirmCallback = null
      ) {
        document.getElementById("popupTitle").textContent = title;
        document.getElementById("popupMessage").textContent = message;

        // Show/hide appropriate buttons
        document.getElementById("popup-ok-button").style.display =
          isConfirmation ? "none" : "block";
        document.getElementById("popup-confirm-buttons").style.display =
          isConfirmation ? "flex" : "none";

        // Set up confirmation callback if provided
        if (isConfirmation && confirmCallback) {
          const yesButton = document.getElementById("popup-yes-button");
          // Remove any existing event listeners
          const newYesButton = yesButton.cloneNode(true);
          yesButton.parentNode.replaceChild(newYesButton, yesButton);

          // Add new event listener
          newYesButton.addEventListener("click", function () {
            closePopup();
            confirmCallback();
          });
        }

        document.getElementById("customPopup").classList.add("active");
      }

      // Close custom popup
      function closePopup() {
        document.getElementById("customPopup").classList.remove("active");
      }

      // Function to load enquiries
      async function loadEnquiries() {
        const loadingElement = document.getElementById("enquiries-loading");
        const errorElement = document.getElementById("enquiries-error");
        const tableContainer = document.getElementById(
          "enquiries-table-container"
        );

        try {
          loadingElement.classList.remove("hidden");
          hideError("enquiries-error");

          const response = await fetch("/api/enquiries");
          if (!response.ok) {
            throw new Error("Failed to fetch enquiries");
          }

          const enquiries = await response.json();

          if (enquiries.length === 0) {
            tableContainer.innerHTML = "<p>No enquiries found.</p>";
          } else {
            // Create table
            let tableHtml = `
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Enquiry Type</th>
                                    <th>Child DOB</th>
                                    <th>Weight (kg)</th>
                                    <th>Gender</th>
                                    <th>Address</th>
                                    <th>Allergies</th>
                                    <th>Package</th>
                                    <th>Shoot Date</th>
                                    <th>Time Slot</th>
                                    <th>Submission Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                    `;

            // Add rows
            enquiries.forEach((enquiry) => {
              // Format date display
              let dateDisplay = enquiry.shoot_date ? formatDate(enquiry.shoot_date) : "N/A";

              tableHtml += `
                            <tr id="enquiry-row-${enquiry._id}" data-id="${
                enquiry._id
              }">
                                <td data-label="Name" data-field="name">${
                                  enquiry.name
                                }</td>
                                <td data-label="Email" data-field="email">${
                                  enquiry.email
                                }</td>
                                <td data-label="Phone" data-field="mobile">${
                                  enquiry.mobile
                                }</td>
                                <td data-label="Enquiry Type" data-field="enquiry_type">${
                                  enquiry.enquiry_type
                                }</td>
                                <td data-label="Child DOB" data-field="child_dob">${
                                  enquiry.child_dob
                                    ? formatDate(enquiry.child_dob)
                                    : "N/A"
                                }</td>
                                <td data-label="Weight (kg)" data-field="child_weight_kg">${
                                  enquiry.child_weight_kg || "N/A"
                                }</td>
                                <td data-label="Gender" data-field="gender">${
                                  enquiry.gender || "N/A"
                                }</td>
                                <td data-label="Address" data-field="address">${
                                  enquiry.address || "N/A"
                                }</td>
                                <td data-label="Allergies" data-field="allergies">${
                                  enquiry.allergies || "N/A"
                                }</td>
                                <td data-label="Package" data-field="preferred_package">${
                                  enquiry.preferred_package || "N/A"
                                }</td>
                                <td data-label="Shoot Date" data-field="shoot_date">
                                  ${dateDisplay}
                                </td>
                                <td data-label="Time Slot" data-field="time_slot">
                                  ${enquiry.time_slot || "N/A"}
                                </td>
                                <td data-label="Submission Date">${formatDate(
                                  enquiry.submissionDate
                                )}</td>
                                <td data-label="Actions">
                                    <button class="action-button edit-button" onclick="editEnquiry('${
                                      enquiry._id
                                    }')">
                                        Edit
                                    </button>
                                    <button class="action-button" onclick="convertToBooking('${
                                      enquiry._id
                                    }')">
                                        Convert
                                    </button>
                                    <button class="action-button delete-button" onclick="deleteEnquiry('${
                                      enquiry._id
                                    }')">
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        `;
            });

            tableHtml += `
                            </tbody>
                        </table>
                    `;

            tableContainer.innerHTML = tableHtml;
          }
        } catch (error) {
          console.error("Error loading enquiries:", error);
          showError(
            "enquiries-error",
            "Failed to load enquiries. Please try again."
          );
        } finally {
          loadingElement.classList.add("hidden");
        }
      }

      // Function to load bookings
      async function loadBookings() {
        const loadingElement = document.getElementById("bookings-loading");
        const errorElement = document.getElementById("bookings-error");
        const tableContainer = document.getElementById(
          "bookings-table-container"
        );

        try {
          loadingElement.classList.remove("hidden");
          hideError("bookings-error");

          const response = await fetch("/api/bookings");
          if (!response.ok) {
            throw new Error("Failed to fetch bookings");
          }

          const bookings = await response.json();

          if (bookings.length === 0) {
            tableContainer.innerHTML = "<p>No bookings found.</p>";
          } else {
            // Create table
            let tableHtml = `
                        <table>
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Shoot Type</th>
                                    <th>Child DOB</th>
                                    <th>Weight (kg)</th>
                                    <th>Gender</th>
                                    <th>Address</th>
                                    <th>Allergies</th>
                                    <th>Package</th>
                                    <th>Shoot Date</th>
                                    <th>Time Slot</th>
                                    <th>Status</th>
                                    <th>Payment</th>
                                    <th>Created</th>
                                    <th style="width: 150px;">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                    `;

            // Add rows
            bookings.forEach((booking) => {
              // Format date display
              let dateDisplay = booking.shoot_date ? formatDate(booking.shoot_date) : "N/A";

              tableHtml += `
                            <tr id="booking-row-${booking._id}" data-id="${
                booking._id
              }">
                                <td data-label="Name" data-field="name">${
                                  booking.name
                                }</td>
                                <td data-label="Email" data-field="email">${
                                  booking.email
                                }</td>
                                <td data-label="Phone" data-field="mobile">${
                                  booking.mobile
                                }</td>
                                <td data-label="Shoot Type" data-field="enquiry_type">${
                                  booking.enquiry_type
                                }</td>
                                <td data-label="Child DOB" data-field="child_dob">${
                                  booking.child_dob
                                    ? formatDate(booking.child_dob)
                                    : "N/A"
                                }</td>
                                <td data-label="Weight (kg)" data-field="child_weight_kg">${
                                  booking.child_weight_kg || "N/A"
                                }</td>
                                <td data-label="Gender" data-field="gender">${
                                  booking.gender || "N/A"
                                }</td>
                                <td data-label="Address" data-field="address">${
                                  booking.address || "N/A"
                                }</td>
                                <td data-label="Allergies" data-field="allergies">${
                                  booking.allergies || "N/A"
                                }</td>
                                <td data-label="Package" data-field="preferred_package">${
                                  booking.preferred_package || "N/A"
                                }</td>
                                <td data-label="Shoot Date" data-field="shoot_date">
                                  ${dateDisplay}
                                </td>
                                <td data-label="Time Slot" data-field="time_slot">
                                  ${booking.time_slot || "N/A"}
                                </td>
                                <td data-label="Status" data-field="status">${
                                  booking.status
                                }</td>
                                <td data-label="Payment" data-field="payment_status">${
                                  booking.payment_status
                                }</td>
                                <td data-label="Created">${formatDate(
                                  booking.created_at
                                )}</td>
                                <td data-label="Actions">
                                    <button class="action-button edit-button" onclick="editBooking('${
                                      booking._id
                                    }')">
                                        Edit
                                    </button>
                                    <button class="action-button delete-button" onclick="deleteBooking('${
                                      booking._id
                                    }')">
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        `;
            });

            tableHtml += `
                            </tbody>
                        </table>
                    `;

            tableContainer.innerHTML = tableHtml;
          }
        } catch (error) {
          console.error("Error loading bookings:", error);
          showError(
            "bookings-error",
            "Failed to load bookings. Please try again."
          );
        } finally {
          loadingElement.classList.add("hidden");
        }
      }

      // Function to load gallery images
      async function loadGallery() {
        const loadingElement = document.getElementById("gallery-loading");
        const errorElement = document.getElementById("gallery-error");
        const galleryContainer = document.getElementById("gallery-container");

        try {
          loadingElement.classList.remove("hidden");
          hideError("gallery-error");

          const response = await fetch("/api/images");
          if (!response.ok) {
            throw new Error("Failed to fetch images");
          }

          const images = await response.json();

          if (images.length === 0) {
            galleryContainer.innerHTML =
              "<p>No images found in the gallery.</p>";
          } else {
            let galleryHtml = "";

            // Add images
            images.forEach((image) => {
              galleryHtml += `
                            <div class="gallery-item" data-id="${image._id}">
                                <div class="actions">
                                    <button class="action-button delete-button" onclick="deleteImage('${image._id}')">Delete</button>
                                </div>
                                <img src="${image.path}" alt="${image.alt}">
                                <div class="caption">
                                    ${image.alt} (Order: ${image.order})
                                </div>
                            </div>
                        `;
            });

            galleryContainer.innerHTML = galleryHtml;
          }
        } catch (error) {
          console.error("Error loading gallery:", error);
          showError(
            "gallery-error",
            "Failed to load gallery images. Please try again."
          );
        } finally {
          loadingElement.classList.add("hidden");
        }
      }

      // Function to load calendar data
      async function loadCalendarData() {
        const loadingElement = document.getElementById("calendar-loading");
        const errorElement = document.getElementById("calendar-error");

        try {
          loadingElement.classList.remove("hidden");
          hideError("calendar-error");

          const response = await fetch("/api/calendar-data");
          if (!response.ok) {
            throw new Error("Failed to fetch calendar data");
          }

          calendarData = await response.json();
          console.log("Calendar data loaded:", calendarData);

          // Initialize calendar
          initializeCalendar();
        } catch (error) {
          console.error("Error loading calendar data:", error);
          showError(
            "calendar-error",
            "Failed to load calendar data. Please try again."
          );
        } finally {
          loadingElement.classList.add("hidden");
        }
      }

      // Initialize calendar
      function initializeCalendar() {
        // Set up current date
        const today = new Date();
        let currentMonth = today.getMonth();
        let currentYear = today.getFullYear();

        // Populate year dropdown (current year - 2 to current year + 5)
        const yearSelect = document.getElementById("calendar-year");
        yearSelect.innerHTML = "";
        for (let year = currentYear - 2; year <= currentYear + 5; year++) {
          const option = document.createElement("option");
          option.value = year;
          option.textContent = year;
          if (year === currentYear) {
            option.selected = true;
          }
          yearSelect.appendChild(option);
        }

        // Set current month in dropdown
        document.getElementById("calendar-month").value = currentMonth;

        // Set up event listeners for navigation
        document.getElementById("prev-month").addEventListener("click", () => {
          if (currentMonth === 0) {
            currentMonth = 11;
            currentYear--;
          } else {
            currentMonth--;
          }
          updateCalendarDisplay(currentMonth, currentYear);
          updateMonthYearSelects(currentMonth, currentYear);
        });

        document.getElementById("next-month").addEventListener("click", () => {
          if (currentMonth === 11) {
            currentMonth = 0;
            currentYear++;
          } else {
            currentMonth++;
          }
          updateCalendarDisplay(currentMonth, currentYear);
          updateMonthYearSelects(currentMonth, currentYear);
        });

        // Set up event listeners for month/year selects
        document
          .getElementById("calendar-month")
          .addEventListener("change", function () {
            currentMonth = parseInt(this.value);
            updateCalendarDisplay(currentMonth, currentYear);
          });

        document
          .getElementById("calendar-year")
          .addEventListener("change", function () {
            currentYear = parseInt(this.value);
            updateCalendarDisplay(currentMonth, currentYear);
          });

        // Set up today button
        document
          .getElementById("calendar-today-btn")
          .addEventListener("click", () => {
            const today = new Date();
            currentMonth = today.getMonth();
            currentYear = today.getFullYear();
            updateCalendarDisplay(currentMonth, currentYear);
            updateMonthYearSelects(currentMonth, currentYear);
          });

        // Set up date blocking form
        document
          .getElementById("date-block-form")
          .addEventListener("submit", async function (e) {
            e.preventDefault();

            const startDate = document.getElementById("block-start-date").value;
            const endDate = document.getElementById("block-end-date").value;
            const reason = document.getElementById("block-reason").value;

            if (!startDate || !endDate) {
              showPopup("Error", "Please select both start and end dates to block.");
              return;
            }

            try {
              const response = await fetch("/api/block-dates", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  start_date: startDate,
                  end_date: endDate,
                  reason: reason || "Blocked by admin",
                }),
              });

              if (!response.ok) {
                throw new Error("Failed to block date");
              }

              const result = await response.json();

              // Reset form
              this.reset();

              // Reload calendar data
              await loadCalendarData();

              showPopup("Success", "Date blocked successfully!");
            } catch (error) {
              console.error("Error blocking date:", error);
              showPopup("Error", "Failed to block date. Please try again.");
            }
          });

        // Initial render
        updateCalendarDisplay(currentMonth, currentYear);
      }

      // Update month/year select elements
      function updateMonthYearSelects(month, year) {
        document.getElementById("calendar-month").value = month;
        document.getElementById("calendar-year").value = year;
      }

      // Update calendar display
      function updateCalendarDisplay(month, year) {
        const calendarDays = document.getElementById("calendar-days");
        const monthDisplay = document.getElementById("month-display");

        // Clear previous days
        calendarDays.innerHTML = "";

        // Update month display
        const monthNames = [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ];
        monthDisplay.innerHTML = `<span>${monthNames[month]}</span> ${year}`;

        // Get first day of month and total days
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        // Get day of week for first day (0 = Sunday, so we adjust to make Monday = 0)
        let firstDayOfWeek = firstDay.getDay() - 1;
        if (firstDayOfWeek < 0) firstDayOfWeek = 6; // Sunday becomes 6

        // Get today's date for highlighting
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Add days from previous month to fill the first row
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = 0; i < firstDayOfWeek; i++) {
          const dayNum = prevMonthLastDay - firstDayOfWeek + i + 1;
          const dayElement = createCalendarDay(
            dayNum,
            "other-month",
            new Date(year, month - 1, dayNum)
          );
          calendarDays.appendChild(dayElement);
        }

        // Add days of current month
        for (let i = 1; i <= lastDay.getDate(); i++) {
          const currentDate = new Date(year, month, i);
          currentDate.setHours(0, 0, 0, 0);

          // Check if date is today
          const isToday = currentDate.getTime() === today.getTime();

          // Check if date is selected
          const isSelected =
            selectedDate && currentDate.getTime() === selectedDate.getTime();

          // Create classes for the day
          let classes = [];
          if (isToday) classes.push("today");
          if (isSelected) classes.push("selected");

          // Add events for this day
          const dayEvents = getEventsForDate(currentDate);

          // Determine background class based on events
          if (dayEvents.enquiries.length > 0) {
            classes.push("enquiry");
          }
          if (dayEvents.bookingsPending.length > 0) {
            classes.push("booking-pending");
          }
          if (dayEvents.bookingsPaid.length > 0) {
            classes.push("booking-paid");
          }
          if (dayEvents.blocked) {
            classes.push("blocked");
          }

          const dayElement = createCalendarDay(
            i,
            classes.join(" "),
            currentDate,
            dayEvents
          );
          calendarDays.appendChild(dayElement);
        }

        // Add days from next month to fill the last row
        const totalDaysDisplayed = firstDayOfWeek + lastDay.getDate();
        const remainingCells = 7 - (totalDaysDisplayed % 7);
        if (remainingCells < 7) {
          for (let i = 1; i <= remainingCells; i++) {
            const dayElement = createCalendarDay(
              i,
              "other-month",
              new Date(year, month + 1, i)
            );
            calendarDays.appendChild(dayElement);
          }
        }
      }

      // Create a calendar day element
      function createCalendarDay(dayNum, classes, date, events = null) {
        const dayElement = document.createElement("div");
        dayElement.className = `calendar-day ${classes}`;

        // Add day number
        const dayNumber = document.createElement("div");
        dayNumber.className = "day-number";
        dayNumber.textContent = dayNum;
        dayElement.appendChild(dayNumber);

        // Add events if available
        if (events) {
          // Add event items (limited to 3 for space)
          const eventList = document.createElement("div");
          eventList.className = "event-list";

          // Add enquiries
          events.enquiries.slice(0, 1).forEach((event) => {
            const eventItem = document.createElement("div");
            eventItem.className = "event-item enquiry";
            eventItem.textContent = `${event.name} (Enquiry)`;
            eventList.appendChild(eventItem);
          });

          // Add bookings with pending payment
          events.bookingsPending.slice(0, 1).forEach((event) => {
            const eventItem = document.createElement("div");
            eventItem.className = "event-item booking-pending";
            eventItem.textContent = `${event.name} (Pending)`;
            eventList.appendChild(eventItem);
          });

          // Add bookings with paid/partial payment
          events.bookingsPaid.slice(0, 1).forEach((event) => {
            const eventItem = document.createElement("div");
            eventItem.className = "event-item booking-paid";
            eventItem.textContent = `${event.name} (Paid)`;
            eventList.appendChild(eventItem);
          });

          // If there are more events than we can display
          const totalEvents =
            events.enquiries.length +
            events.bookingsPending.length +
            events.bookingsPaid.length;
          if (totalEvents > 3) {
            const moreItem = document.createElement("div");
            moreItem.className = "event-item";
            moreItem.textContent = `+ ${totalEvents - 3} more`;
            eventList.appendChild(moreItem);
          }

          dayElement.appendChild(eventList);

          // Add click event to show tooltip with all events
          if (totalEvents > 0 || events.blocked) {
            dayElement.addEventListener("click", function (e) {
              showEventTooltip(e, date, events);
              e.stopPropagation();
            });
          }
        }

        return dayElement;
      }

      // Get events for a specific date
      function getEventsForDate(date) {
        const dateString = date.toISOString().split("T")[0];
        const events = {
          enquiries: [],
          bookingsPending: [],
          bookingsPaid: [],
          blocked: false,
        };

        // Check enquiries
        calendarData.enquiries.forEach((enquiry) => {
          if (isDateMatch(date, enquiry)) {
            events.enquiries.push(enquiry);
          }
        });

        // Check bookings
        calendarData.bookings.forEach((booking) => {
          // Skip refunded bookings
          if (booking.payment_status === "Refunded") {
            return;
          }

          if (isDateMatch(date, booking)) {
            if (booking.payment_status === "Pending") {
              events.bookingsPending.push(booking);
            } else {
              // Paid or Partial
              events.bookingsPaid.push(booking);
            }
          }
        });

        // Check blocked dates
        if (calendarData.blockedDates) {
          calendarData.blockedDates.forEach((blockedDate) => {
            if (isDateInRange(date, blockedDate.start_date, blockedDate.end_date)) {
              events.blocked = true;
            }
          });
        }

        return events;
      }

      // Check if a date matches an event date
      function isDateMatch(date, event) {
        const dateString = date.toISOString().split("T")[0];

        // Check if event has a shoot_date
        if (event.shoot_date) {
          const eventDate = new Date(event.shoot_date);
          eventDate.setHours(0, 0, 0, 0);

          return dateString === eventDate.toISOString().split("T")[0];
        }

        return false;
      }

      // Check if a date is within a range
      function isDateInRange(date, startDate, endDate) {
        const checkDate = new Date(date);
        checkDate.setHours(0, 0, 0, 0);
        
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        
        return checkDate >= start && checkDate <= end;
      }

      // Show event tooltip
      function showEventTooltip(event, date, events) {
        const tooltip = document.getElementById("event-tooltip");
        const tooltipDate = document.getElementById("tooltip-date");
        const tooltipContent = document.getElementById("tooltip-content");

        // Format date for display
        const formattedDate = date.toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        });

        tooltipDate.textContent = formattedDate;
        tooltipContent.innerHTML = "";

        // Add blocked date info if applicable
        if (events.blocked) {
          const item = document.createElement("div");
          item.className = "event-tooltip-item blocked";
          item.innerHTML = `
            <strong>BLOCKED DATE</strong><br>
            <small>This date has been blocked by an administrator</small>
          `;
          tooltipContent.appendChild(item);
        }

        // Add enquiries
        if (events.enquiries.length > 0) {
          events.enquiries.forEach((enquiry) => {
            const item = document.createElement("div");
            item.className = "event-tooltip-item enquiry";
            item.innerHTML = `
              <strong>${enquiry.name}</strong> (Enquiry)<br>
              <small>${enquiry.email} | ${enquiry.mobile}</small><br>
              <small>${enquiry.enquiry_type} | Package: ${enquiry.preferred_package || 'N/A'}</small>
              ${enquiry.time_slot ? `<br><small>Time: ${enquiry.time_slot}</small>` : ''}
            `;
            tooltipContent.appendChild(item);
          });
        }

        // Add bookings with pending payment
        if (events.bookingsPending.length > 0) {
          events.bookingsPending.forEach((booking) => {
            const item = document.createElement("div");
            item.className = "event-tooltip-item booking-pending";
            item.innerHTML = `
              <strong>${booking.name}</strong> (Booking - Pending Payment)<br>
              <small>${booking.email} | ${booking.mobile}</small><br>
              <small>${booking.enquiry_type} | Package: ${booking.preferred_package || 'N/A'}</small>
              ${booking.time_slot ? `<br><small>Time: ${booking.time_slot}</small>` : ''}
            `;
            tooltipContent.appendChild(item);
          });
        }

        // Add bookings with paid/partial payment
        if (events.bookingsPaid.length > 0) {
          events.bookingsPaid.forEach((booking) => {
            const item = document.createElement("div");
            item.className = "event-tooltip-item booking-paid";
            item.innerHTML = `
              <strong>${booking.name}</strong> (Booking - ${booking.payment_status})<br>
              <small>${booking.email} | ${booking.mobile}</small><br>
              <small>${booking.enquiry_type} | Package: ${booking.preferred_package || 'N/A'}</small>
              ${booking.time_slot ? `<br><small>Time: ${booking.time_slot}</small>` : ''}
            `;
            tooltipContent.appendChild(item);
          });
        }

        // Position tooltip
        const rect = event.target.getBoundingClientRect();
        tooltip.style.top = `${rect.bottom + window.scrollY + 10}px`;
        tooltip.style.left = `${rect.left + window.scrollX}px`;

        // Show tooltip
        tooltip.style.display = "block";

        // Add click event to document to hide tooltip when clicking outside
        document.addEventListener("click", hideEventTooltip);
        event.stopPropagation();
      }

      // Hide event tooltip
      function hideEventTooltip() {
        document.getElementById("event-tooltip").style.display = "none";
        document.removeEventListener("click", hideEventTooltip);
      }

      // Function to convert enquiry to booking
      function convertToBooking(enquiryId) {
        showPopup(
          "Confirm Conversion",
          "Are you sure you want to convert this enquiry to a booking? The original enquiry will be deleted.",
          true, // isConfirmation
          async function () {
            // confirmCallback
            try {
              const response = await fetch(
                `/api/convert-to-booking/${enquiryId}`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                }
              );

              if (!response.ok) {
                throw new Error("Failed to convert enquiry to booking");
              }

              const result = await response.json();

              // Reload data
              await loadEnquiries();
              await loadBookings();
              await loadCalendarData();

              // Show success popup
              showPopup(
                "Success",
                "Enquiry successfully converted to booking and original enquiry deleted!"
              );
            } catch (error) {
              console.error("Error converting enquiry to booking:", error);
              showPopup(
                "Error",
                "Failed to convert enquiry to booking. Please try again."
              );
            }
          }
        );
      }

      // Function to delete enquiry
      function deleteEnquiry(enquiryId) {
        showPopup(
          "Confirm Deletion",
          "Are you sure you want to delete this enquiry? This action cannot be undone.",
          true, // isConfirmation
          async function () {
            // confirmCallback
            try {
              const response = await fetch(`/api/enquiries/${enquiryId}`, {
                method: "DELETE",
              });

              if (!response.ok) {
                throw new Error("Failed to delete enquiry");
              }

              // Reload data
              await loadEnquiries();
              await loadCalendarData();
              showPopup("Success", "Enquiry deleted successfully!");
            } catch (error) {
              console.error("Error deleting enquiry:", error);
              showPopup("Error", "Failed to delete enquiry. Please try again.");
            }
          }
        );
      }

      // Function to edit enquiry
      function editEnquiry(enquiryId) {
        const row = document.getElementById(`enquiry-row-${enquiryId}`);
        const cells = row.querySelectorAll("td[data-field]");

        // Check if already in edit mode
        if (row.classList.contains("editing")) {
          return;
        }

        // Mark row as being edited
        row.classList.add("editing");

        // Store original values
        row.dataset.original = JSON.stringify(
          Array.from(cells).reduce((obj, cell) => {
            obj[cell.dataset.field] = cell.textContent;
            return obj;
          }, {})
        );

        // Replace each cell with an input
        cells.forEach((cell) => {
          const fieldName = cell.dataset.field;
          const value = cell.textContent === "N/A" ? "" : cell.textContent;

          cell.classList.add("editable-cell");

          if (fieldName === "child_dob") {
            // Date fields
            const dateValue = value !== "N/A" ? formatDateForInput(value) : "";
            cell.innerHTML = `<input type="date" name="${fieldName}" value="${dateValue}">`;
          } else if (fieldName === "shoot_date") {
            // Date field - single date
            const dateValue = value !== "N/A" ? formatDateForInput(value) : "";
            cell.innerHTML = `<input type="date" name="${fieldName}" value="${dateValue}">`;
          } else if (fieldName === "time_slot") {
            // Time slot dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="" ${value === "N/A" ? "selected" : ""}>None</option>
                            <option value="Morning" ${value === "Morning" ? "selected" : ""}>Morning</option>
                            <option value="Afternoon" ${value === "Afternoon" ? "selected" : ""}>Afternoon</option>
                            <option value="Evening" ${value === "Evening" ? "selected" : ""}>Evening</option>
                        </select>
                    `;
          } else if (fieldName === "enquiry_type") {
            // Enquiry type dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="Newborn Photoshoot" ${
                              value === "Newborn Photoshoot" ? "selected" : ""
                            }>Newborn Photoshoot</option>
                            <option value="Toddler Photoshoot" ${
                              value === "Toddler Photoshoot" ? "selected" : ""
                            }>Toddler Photoshoot</option>
                            <option value="Cake Smash" ${
                              value === "Cake Smash" ? "selected" : ""
                            }>Cake Smash</option>
                            <option value="Family Portraits" ${
                              value === "Family Portraits" ? "selected" : ""
                            }>Family Portraits</option>
                        </select>
                    `;
          } else if (fieldName === "gender") {
            // Gender dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="Boy" ${
                              value === "Boy" ? "selected" : ""
                            }>Boy</option>
                            <option value="Girl" ${
                              value === "Girl" ? "selected" : ""
                            }>Girl</option>
                            <option value="Prefer not to say" ${
                              value === "Prefer not to say" ? "selected" : ""
                            }>Prefer not to say</option>
                        </select>
                    `;
          } else if (fieldName === "preferred_package") {
            // Package dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="" ${
                              value === "N/A" ? "selected" : ""
                            }>None</option>
                            <option value="Basic" ${
                              value === "Basic" ? "selected" : ""
                            }>Basic</option>
                            <option value="Premium" ${
                              value === "Premium" ? "selected" : ""
                            }>Premium</option>
                            <option value="Deluxe" ${
                              value === "Deluxe" ? "selected" : ""
                            }>Deluxe</option>
                        </select>
                    `;
          } else if (fieldName === "address" || fieldName === "allergies") {
            // Textarea for longer text
            cell.innerHTML = `<textarea name="${fieldName}">${
              value === "N/A" ? "" : value
            }</textarea>`;
          } else if (fieldName === "child_weight_kg") {
            // Number input for weight
            cell.innerHTML = `<input type="number" name="${fieldName}" step="0.1" min="0" value="${
              value === "N/A" ? "" : value
            }">`;
          } else {
            // Regular text input for other fields
            cell.innerHTML = `<input type="text" name="${fieldName}" value="${
              value === "N/A" ? "" : value
            }">`;
          }
        });

        // Replace edit button with save and cancel buttons
        const actionsCell = row.querySelector('td[data-label="Actions"]');
        const originalContent = actionsCell.innerHTML;
        actionsCell.dataset.original = originalContent;

        actionsCell.innerHTML = `
                <button class="action-button submit-button" onclick="saveEnquiry('${enquiryId}')">Save</button>
                <button class="action-button cancel-button" onclick="cancelEditEnquiry('${enquiryId}')">Cancel</button>
            `;
      }

      // Function to save edited enquiry
      async function saveEnquiry(enquiryId) {
        const row = document.getElementById(`enquiry-row-${enquiryId}`);
        const cells = row.querySelectorAll("td[data-field]");

        // Collect form data
        const formData = {};
        cells.forEach((cell) => {
          const fieldName = cell.dataset.field;
          const input = cell.querySelector("input, select, textarea");
          if (input) {
            formData[fieldName] = input.value;
          }
        });

        console.log("Form data being sent to server:", formData);

        try {
          const response = await fetch(`/api/enquiries/${enquiryId}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(formData),
          });

          if (!response.ok) {
            throw new Error("Failed to update enquiry");
          }

          // Reload data
          await loadEnquiries();
          await loadCalendarData();
          showPopup("Success", "Enquiry updated successfully!");
        } catch (error) {
          console.error("Error updating enquiry:", error);
          showPopup("Error", "Failed to update enquiry. Please try again.");

          // Restore row to original state
          cancelEditEnquiry(enquiryId);
        }
      }

      // Function to cancel enquiry editing
      function cancelEditEnquiry(enquiryId) {
        const row = document.getElementById(`enquiry-row-${enquiryId}`);

        // Remove editing class
        row.classList.remove("editing");

        // Restore original values
        if (row.dataset.original) {
          const originalData = JSON.parse(row.dataset.original);
          const cells = row.querySelectorAll("td[data-field]");

          cells.forEach((cell) => {
            const fieldName = cell.dataset.field;
            cell.textContent = originalData[fieldName] || "N/A";
            cell.classList.remove("editable-cell");
          });
        }

        // Restore original actions
        const actionsCell = row.querySelector('td[data-label="Actions"]');
        if (actionsCell.dataset.original) {
          actionsCell.innerHTML = actionsCell.dataset.original;
        }
      }

      // Function to edit booking
      function editBooking(bookingId) {
        const row = document.getElementById(`booking-row-${bookingId}`);
        const cells = row.querySelectorAll("td[data-field]");

        // Check if already in edit mode
        if (row.classList.contains("editing")) {
          return;
        }

        // Mark row as being edited
        row.classList.add("editing");

        // Store original values
        row.dataset.original = JSON.stringify(
          Array.from(cells).reduce((obj, cell) => {
            obj[cell.dataset.field] = cell.textContent;
            return obj;
          }, {})
        );

        // Replace each cell with an input
        cells.forEach((cell) => {
          const fieldName = cell.dataset.field;
          const value = cell.textContent === "N/A" ? "" : cell.textContent;

          cell.classList.add("editable-cell");

          if (fieldName === "child_dob") {
            // Date fields
            const dateValue = value !== "N/A" ? formatDateForInput(value) : "";
            cell.innerHTML = `<input type="date" name="${fieldName}" value="${dateValue}">`;
          } else if (fieldName === "shoot_date") {
            // Date field - single date
            const dateValue = value !== "N/A" ? formatDateForInput(value) : "";
            cell.innerHTML = `<input type="date" name="${fieldName}" value="${dateValue}">`;
          } else if (fieldName === "time_slot") {
            // Time slot dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="" ${value === "N/A" ? "selected" : ""}>None</option>
                            <option value="Morning" ${value === "Morning" ? "selected" : ""}>Morning</option>
                            <option value="Afternoon" ${value === "Afternoon" ? "selected" : ""}>Afternoon</option>
                            <option value="Evening" ${value === "Evening" ? "selected" : ""}>Evening</option>
                        </select>
                    `;
          } else if (fieldName === "enquiry_type") {
            // Enquiry type dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="Newborn Photoshoot" ${
                              value === "Newborn Photoshoot" ? "selected" : ""
                            }>Newborn Photoshoot</option>
                            <option value="Toddler Photoshoot" ${
                              value === "Toddler Photoshoot" ? "selected" : ""
                            }>Toddler Photoshoot</option>
                            <option value="Cake Smash" ${
                              value === "Cake Smash" ? "selected" : ""
                            }>Cake Smash</option>
                            <option value="Family Portraits" ${
                              value === "Family Portraits" ? "selected" : ""
                            }>Family Portraits</option>
                        </select>
                    `;
          } else if (fieldName === "gender") {
            // Gender dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="Boy" ${
                              value === "Boy" ? "selected" : ""
                            }>Boy</option>
                            <option value="Girl" ${
                              value === "Girl" ? "selected" : ""
                            }>Girl</option>
                            <option value="Prefer not to say" ${
                              value === "Prefer not to say" ? "selected" : ""
                            }>Prefer not to say</option>
                        </select>
                    `;
          } else if (fieldName === "preferred_package") {
            // Package dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="" ${
                              value === "N/A" ? "selected" : ""
                            }>None</option>
                            <option value="Basic" ${
                              value === "Basic" ? "selected" : ""
                            }>Basic</option>
                            <option value="Premium" ${
                              value === "Premium" ? "selected" : ""
                            }>Premium</option>
                            <option value="Deluxe" ${
                              value === "Deluxe" ? "selected" : ""
                            }>Deluxe</option>
                        </select>
                    `;
          } else if (fieldName === "status") {
            // Status dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="Confirmed" ${
                              value === "Confirmed" ? "selected" : ""
                            }>Confirmed</option>
                            <option value="Pending" ${
                              value === "Pending" ? "selected" : ""
                            }>Pending</option>
                            <option value="Cancelled" ${
                              value === "Cancelled" ? "selected" : ""
                            }>Cancelled</option>
                            <option value="Completed" ${
                              value === "Completed" ? "selected" : ""
                            }>Completed</option>
                        </select>
                    `;
          } else if (fieldName === "payment_status") {
            // Payment status dropdown
            cell.innerHTML = `
                        <select name="${fieldName}">
                            <option value="Pending" ${
                              value === "Pending" ? "selected" : ""
                            }>Pending</option>
                            <option value="Paid" ${
                              value === "Paid" ? "selected" : ""
                            }>Paid</option>
                            <option value="Partial" ${
                              value === "Partial" ? "selected" : ""
                            }>Partial</option>
                            <option value="Refunded" ${
                              value === "Refunded" ? "selected" : ""
                            }>Refunded</option>
                        </select>
                    `;
          } else if (fieldName === "address" || fieldName === "allergies") {
            // Textarea for longer text
            cell.innerHTML = `<textarea name="${fieldName}">${
              value === "N/A" ? "" : value
            }</textarea>`;
          } else if (fieldName === "child_weight_kg") {
            // Number input for weight
            cell.innerHTML = `<input type="number" name="${fieldName}" step="0.1" min="0" value="${
              value === "N/A" ? "" : value
            }">`;
          } else {
            // Regular text input for other fields
            cell.innerHTML = `<input type="text" name="${fieldName}" value="${
              value === "N/A" ? "" : value
            }">`;
          }
        });

        // Replace edit button with save and cancel buttons
        const actionsCell = row.querySelector('td[data-label="Actions"]');
        const originalContent = actionsCell.innerHTML;
        actionsCell.dataset.original = originalContent;

        actionsCell.innerHTML = `
                <button class="action-button submit-button" onclick="saveBooking('${bookingId}')">Save</button>
                <button class="action-button cancel-button" onclick="cancelEditBooking('${bookingId}')">Cancel</button>
            `;
      }

      // Function to save edited booking
      async function saveBooking(bookingId) {
        const row = document.getElementById(`booking-row-${bookingId}`);
        const cells = row.querySelectorAll("td[data-field]");

        // Collect form data
        const formData = {};
        cells.forEach((cell) => {
          const fieldName = cell.dataset.field;
          const input = cell.querySelector("input, select, textarea");
          if (input) {
            formData[fieldName] = input.value;
          }
        });

        console.log("Form data being sent to server:", formData);

        try {
          const response = await fetch(`/api/bookings/${bookingId}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(formData),
          });

          if (!response.ok) {
            throw new Error("Failed to update booking");
          }

          // Reload data
          await loadBookings();
          await loadCalendarData();
          showPopup("Success", "Booking updated successfully!");
        } catch (error) {
          console.error("Error updating booking:", error);
          showPopup("Error", "Failed to update booking. Please try again.");

          // Restore row to original state
          cancelEditBooking(bookingId);
        }
      }

      // Function to cancel booking editing
      function cancelEditBooking(bookingId) {
        const row = document.getElementById(`booking-row-${bookingId}`);

        // Remove editing class
        row.classList.remove("editing");

        // Restore original values
        if (row.dataset.original) {
          const originalData = JSON.parse(row.dataset.original);
          const cells = row.querySelectorAll("td[data-field]");

          cells.forEach((cell) => {
            const fieldName = cell.dataset.field;
            cell.textContent = originalData[fieldName] || "N/A";
            cell.classList.remove("editable-cell");
          });
        }

        // Restore original actions
        const actionsCell = row.querySelector('td[data-label="Actions"]');
        if (actionsCell.dataset.original) {
          actionsCell.innerHTML = actionsCell.dataset.original;
        }
      }

      // Function to delete booking
      function deleteBooking(bookingId) {
        showPopup(
          "Confirm Deletion",
          "Are you sure you want to delete this booking? This action cannot be undone.",
          true, // isConfirmation
          async function () {
            // confirmCallback
            try {
              const response = await fetch(`/api/bookings/${bookingId}`, {
                method: "DELETE",
              });

              if (!response.ok) {
                throw new Error("Failed to delete booking");
              }

              // Reload data
              await loadBookings();
              await loadCalendarData();
              showPopup("Success", "Booking deleted successfully!");
            } catch (error) {
              console.error("Error deleting booking:", error);
              showPopup("Error", "Failed to delete booking. Please try again.");
            }
          }
        );
      }

      // Function to delete image
      function deleteImage(imageId) {
        showPopup(
          "Confirm Deletion",
          "Are you sure you want to delete this image? This action cannot be undone.",
          true, // isConfirmation
          async function () {
            // confirmCallback
            try {
              const response = await fetch(`/api/images/${imageId}`, {
                method: "DELETE",
              });

              if (!response.ok) {
                throw new Error("Failed to delete image");
              }

              // Reload gallery
              await loadGallery();
              showPopup("Success", "Image deleted successfully!");
            } catch (error) {
              console.error("Error deleting image:", error);
              showPopup("Error", "Failed to delete image. Please try again.");
            }
          }
        );
      }

      // Handle image upload form submission
      document
        .getElementById("image-upload-form")
        .addEventListener("submit", async function (e) {
          e.preventDefault();

          const formData = new FormData(this);
          const uploadError = document.getElementById("upload-error");
          const uploadSuccess = document.getElementById("upload-success");

          try {
            uploadError.classList.add("hidden");
            uploadSuccess.classList.add("hidden");

            const response = await fetch("/api/upload-image", {
              method: "POST",
              body: formData,
            });

            if (!response.ok) {
              const errorData = await response.json();
              throw new Error(errorData.error || "Failed to upload image");
            }

            const result = await response.json();

            // Reset form
            this.reset();

            // Show success message
            showPopup("Success", "Image uploaded successfully!");

            // Reload gallery
            await loadGallery();
          } catch (error) {
            console.error("Error uploading image:", error);
            showPopup(
              "Error",
              error.message || "Failed to upload image. Please try again."
            );
          }
        });

      // Load data when page loads
      document.addEventListener("DOMContentLoaded", async function () {
        await loadCalendarData();
        await loadEnquiries();
        await loadBookings();
        await loadGallery();
      });