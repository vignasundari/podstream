angular.module('uploadApp', [])
  .controller('UploadController', function ($scope, $timeout, $http) {
    const API_BASE = "http://localhost:5000";
    $scope.API_BASE = API_BASE;

    // ✅ Check login first
    const loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));
    if (!loggedInUser || loggedInUser.role !== "creator") {
      alert("Please log in as a creator first.");
      window.location.href = "slogin.html";
      return;
    }

    $scope.currentCreator = loggedInUser.username;

    // ✅ Initial values
    $scope.titlePrefix = 'Episode';
    $scope.uploadQueue = [];
    $scope.episodes = [];
    $scope.genres = ["Study", "Motivational Talk", "News", "Comedy", "Biography"];
    $scope.selectedGenre = null;
    $scope.customGenre = "";

    // ✅ Genre select
    $scope.selectGenre = function (g) {
      $scope.selectedGenre = g;
      $scope.customGenre = "";
    };

    // ✅ Upload episodes linked to *this creator only*
    $scope.startUploadQueue = function () {
      const fileInput = document.getElementById('fileInput');
      const thumbnailInput = document.getElementById('thumbnailInput');
      const files = fileInput.files;

      if (!files.length) return alert("Please select audio files.");
      let genre = $scope.customGenre || $scope.selectedGenre;
      if (!genre) return alert("Please select or enter a genre.");

      const thumbnailFile = thumbnailInput.files[0] || null;

      Array.from(files).forEach((file, index) => {
        const name = `${$scope.titlePrefix} ${$scope.episodes.length + index + 1}: ${file.name.split('.').slice(0, -1).join('.') || file.name}`;

        const upload = { name: name, progress: 0 };
        $scope.uploadQueue.push(upload);

        const formData = new FormData();
        formData.append("audio", file);
        formData.append("title", name);
        formData.append("genre", genre);
        formData.append("creator", loggedInUser.username);

        if (thumbnailFile) {
          formData.append("thumbnail", thumbnailFile);
        }

        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${API_BASE}/episodes/upload`, true);

        xhr.upload.onprogress = function (e) {
          if (e.lengthComputable) {
            const percent = Math.min(100, Math.round((e.loaded / e.total) * 100));
            $timeout(() => (upload.progress = percent));
          }
        };

        xhr.onload = function () {
          if (xhr.status === 200) {
            $timeout(() => {
              upload.progress = 100;
              loadEpisodes(); // reload creator’s episodes
            });
          } else {
            console.error("Upload failed:", xhr.responseText);
            alert("Upload failed: " + xhr.responseText);
          }
        };

        xhr.onerror = function () {
          console.error("Upload failed:", file.name);
          alert("Network error while uploading " + file.name);
        };

        xhr.send(formData);
      });
    };

    // ✅ Load only current creator’s episodes
    function loadEpisodes() {
      if (!loggedInUser?.username) return;
      $http.get(`${API_BASE}/episodes/creator/${loggedInUser.username}`)
        .then(res => {
          $scope.episodes = res.data || [];
        })
        .catch(err => {
          console.error("Failed to load episodes:", err);
        });
    }

    // ✅ Sort only current creator’s episodes
    $scope.sortEpisodes = function (type) {
      if (!loggedInUser?.username) return;
      $http.get(`${API_BASE}/episodes/creator/${loggedInUser.username}/sort/${type}`)
        .then(res => {
          $scope.episodes = res.data || [];
        })
        .catch(err => {
          console.error("Failed to sort episodes:", err);
        });
    };

    // ✅ Delete only creator’s episodes
    $scope.removeEpisode = function (id) {
      if (!id) return;
      $http.delete(`${API_BASE}/episodes/${id}`).then(() => {
        loadEpisodes();
      });
    };

    // ✅ Load episodes on page open
    loadEpisodes();
  });
