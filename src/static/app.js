document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function escapeHtml(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
  }

  function addParticipantToCard(activityName, email) {
    const cards = activitiesList.querySelectorAll(".activity-card");
    const activityCard = Array.from(cards).find(
      card => card.querySelector("h4")?.textContent === activityName
    );

    if (!activityCard) {
      return;
    }

    let participantList = activityCard.querySelector(".participants-list");
    const noParticipants = activityCard.querySelector(".no-participants");

    if (!participantList) {
      participantList = document.createElement("ul");
      participantList.className = "participants-list";
      noParticipants?.replaceWith(participantList);
    }

    const participantItem = document.createElement("li");
    participantItem.innerHTML = `
      <span class="participant-email">${escapeHtml(email)}</span>
      <button
        type="button"
        class="delete-participant"
        data-activity="${escapeHtml(activityName)}"
        data-email="${escapeHtml(email)}"
        title="Unregister ${escapeHtml(email)}"
        aria-label="Unregister ${escapeHtml(email)}"
      >&#128465;</button>
    `;
    participantList.appendChild(participantItem);

    const availability = Array.from(activityCard.querySelectorAll("p")).find(
      paragraph => paragraph.textContent.startsWith("Availability:")
    );
    if (availability) {
      const spotsMatch = availability.textContent.match(/(\d+) spots left/);
      if (spotsMatch) {
        const spotsLeft = Math.max(0, Number.parseInt(spotsMatch[1], 10) - 1);
        availability.innerHTML = `<strong>Availability:</strong> ${spotsLeft} spots left`;
      }
    }
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities", { cache: "no-store" });
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;
        const participantList = details.participants.length
          ? `<ul class="participants-list">
              ${details.participants.map(email => `
                <li>
                  <span class="participant-email">${escapeHtml(email)}</span>
                  <button
                    type="button"
                    class="delete-participant"
                    data-activity="${escapeHtml(name)}"
                    data-email="${escapeHtml(email)}"
                    title="Unregister ${escapeHtml(email)}"
                    aria-label="Unregister ${escapeHtml(email)}"
                  >&#128465;</button>
                </li>
              `).join("")}
            </ul>`
          : `<p class="no-participants">No participants yet</p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants">
            <strong>Participants:</strong>
            ${participantList}
          </div>
        `;

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        addParticipantToCard(activity, email);
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  activitiesList.addEventListener("click", async (event) => {
    const deleteButton = event.target.closest(".delete-participant");
    if (!deleteButton) {
      return;
    }

    const activity = deleteButton.dataset.activity;
    const email = deleteButton.dataset.email;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "Failed to unregister participant";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister participant.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering participant:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
