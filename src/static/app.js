document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageEl = document.getElementById("message");

  function showMessage(type, text) {
    messageEl.className = "";
    messageEl.classList.add("message");
    if (type === "success") messageEl.classList.add("success");
    if (type === "error") messageEl.classList.add("error");
    if (type === "info") messageEl.classList.add("info");
    messageEl.textContent = text;
    messageEl.classList.remove("hidden");
    setTimeout(() => messageEl.classList.add("hidden"), 4000);
  }

  function initialsFromEmail(email) {
    const name = email.split("@")[0].replace(/[._\-]/g, " ");
    const parts = name.split(" ").filter(Boolean);
    if (parts.length === 0) return email.slice(0, 1).toUpperCase();
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return (parts[0].slice(0, 1) + parts[1].slice(0, 1)).toUpperCase();
  }

  function createActivityCard(name, info) {
    const card = document.createElement("div");
    card.className = "activity-card";
    card.dataset.activity = name;

    const title = document.createElement("h4");
    title.textContent = name;
    card.appendChild(title);

    const desc = document.createElement("p");
    desc.textContent = info.description;
    card.appendChild(desc);

    const schedule = document.createElement("p");
    schedule.innerHTML = `<strong>Schedule:</strong> ${info.schedule}`;
    card.appendChild(schedule);

    const capacity = document.createElement("p");
    capacity.innerHTML = `<strong>Max participants:</strong> ${info.max_participants}`;
    card.appendChild(capacity);

    // Participants section
    const participantsWrap = document.createElement("div");
    participantsWrap.className = "participants";

    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = "Participants";
    participantsWrap.appendChild(participantsHeading);

    const ul = document.createElement("ul");
    ul.className = "participants-list";

    if (Array.isArray(info.participants) && info.participants.length > 0) {
      info.participants.forEach(email => {
        const li = document.createElement("li");
        const avatar = document.createElement("span");
        avatar.className = "participant-avatar";
        avatar.textContent = initialsFromEmail(email);

        const emailSpan = document.createElement("span");
        emailSpan.className = "participant-email";
        emailSpan.textContent = email;

        li.appendChild(avatar);
        li.appendChild(emailSpan);

        // delete/unregister button
        const del = document.createElement('button');
        del.className = 'participant-delete';
        del.title = 'Unregister participant';
        del.textContent = '✖';
        del.addEventListener('click', (e) => {
          e.stopPropagation();
          const url = `/activities/${encodeURIComponent(name)}/unregister?email=${encodeURIComponent(email)}`;
          fetch(url, { method: 'DELETE' })
            .then(async res => {
              const body = await res.json().catch(() => ({}));
              if (!res.ok) throw new Error(body.detail || body.message || 'Could not unregister');
              showMessage('success', body.message || 'Unregistered successfully.');
              // refresh participants list for this activity
              return fetch('/activities');
            })
            .then(res => res && res.ok ? res.json() : null)
            .then(data => {
              if (data) updateParticipantsUI(name, data[name] && data[name].participants);
            })
            .catch(err => {
              showMessage('error', err.message || 'Error unregistering participant');
              console.error(err);
            });
        });

        li.appendChild(del);
        ul.appendChild(li);
      });
    } else {
      const li = document.createElement("li");
      li.className = "participant-empty";
      li.textContent = "No participants yet.";
      ul.appendChild(li);
    }

    participantsWrap.appendChild(ul);
    card.appendChild(participantsWrap);

    return card;
  }

  // Update participants list for an activity card
  function updateParticipantsUI(activityName, participants) {
    // Find the activity card by matching the dataset value (avoids relying on CSS.escape)
    const cards = document.querySelectorAll('.activity-card');
    let card = null;
    cards.forEach(c => {
      if (c.dataset.activity === activityName) card = c;
    });
    if (!card) return;
    const ul = card.querySelector(".participants-list");
    ul.innerHTML = "";
    if (!participants || participants.length === 0) {
      const li = document.createElement("li");
      li.className = "participant-empty";
      li.textContent = "No participants yet.";
      ul.appendChild(li);
      return;
    }
    participants.forEach(email => {
      const li = document.createElement("li");
      const avatar = document.createElement("span");
      avatar.className = "participant-avatar";
      avatar.textContent = initialsFromEmail(email);

      const emailSpan = document.createElement("span");
      emailSpan.className = "participant-email";
      emailSpan.textContent = email;

      li.appendChild(avatar);
      li.appendChild(emailSpan);

      const del = document.createElement('button');
      del.className = 'participant-delete';
      del.title = 'Unregister participant';
      del.textContent = '✖';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        const url = `/activities/${encodeURIComponent(activityName)}/unregister?email=${encodeURIComponent(email)}`;
        fetch(url, { method: 'DELETE' })
          .then(async res => {
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(body.detail || body.message || 'Could not unregister');
            showMessage('success', body.message || 'Unregistered successfully.');
            return fetch('/activities');
          })
          .then(res => res && res.ok ? res.json() : null)
          .then(data => {
            if (data) updateParticipantsUI(activityName, data[activityName] && data[activityName].participants);
          })
          .catch(err => {
            showMessage('error', err.message || 'Error unregistering participant');
            console.error(err);
          });
      });
      li.appendChild(del);
      ul.appendChild(li);
    });
  }

  // Load activities and render
  function loadActivities() {
    activitiesList.innerHTML = "<p>Loading activities...</p>";
    fetch("/activities")
      .then(res => {
        if (!res.ok) throw new Error("Failed to load activities");
        return res.json();
      })
      .then(data => {
        activitiesList.innerHTML = "";
        activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';
        Object.keys(data).forEach(name => {
          const card = createActivityCard(name, data[name]);
          activitiesList.appendChild(card);

          const opt = document.createElement("option");
          opt.value = name;
          opt.textContent = name;
          activitySelect.appendChild(opt);
        });
      })
      .catch(err => {
        activitiesList.innerHTML = `<p class="error">Could not load activities.</p>`;
        console.error(err);
      });
  }

  signupForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const activityName = activitySelect.value;
    if (!email || !activityName) {
      showMessage("error", "Please provide an email and select an activity.");
      return;
    }

    const url = `/activities/${encodeURIComponent(activityName)}/signup?email=${encodeURIComponent(email)}`;
    fetch(url, { method: "POST" })
      .then(async res => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          const detail = body.detail || body.message || "Sign up failed.";
          throw new Error(detail);
        }
        // optimistic update: fetch latest participants or append
        showMessage("success", body.message || "Signed up successfully.");
        // Update the UI participants list by fetching the activities again
        return fetch("/activities");
      })
      .then(res => res && res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          const participants = data[activityName] && data[activityName].participants;
          updateParticipantsUI(activityName, participants);
        }
      })
      .catch(err => {
        showMessage("error", err.message || "Could not sign up.");
        console.error(err);
      });

    signupForm.reset();
  });

  loadActivities();
});
