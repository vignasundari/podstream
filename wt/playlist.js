var app = angular.module("musicApp", []);

// ✅ Service to fetch podcasts from backend
app.factory("PodcastService", function ($http) {
  return {
    getAllCategories: function () {
      return $http.get("http://localhost:5000/api/podcasts")
                  .then(res => res.data);
    }
  };
});

app.controller("MusicController", function ($scope, $http, PodcastService) {
  const API_BASE = "http://localhost:5000"; // backend base URL
  const PLACEHOLDER = "https://via.placeholder.com/150?text=No+Image"; // fallback image

  $scope.categories = [];
  $scope.searchText = '';
  $scope.selectedGenre = '';
  $scope.username = localStorage.getItem("username") || 'U';
  $scope.currentPodcast = null;

  // ✅ fetch podcasts from backend
  PodcastService.getAllCategories().then(data => {
    data.forEach(category => {
      category.podcasts.forEach(p => {
        // ✅ audio full URL
        if (p.audio || p.audioPath) {
          let audioFile = p.audio || p.audioPath;
          p.audioUrl = `${API_BASE}${audioFile.startsWith("/") ? "" : "/"}${audioFile}`;
        } else {
          p.audioUrl = null;
        }

        // ✅ image full URL
        if (p.thumbnail || p.thumbnailPath) {
          let thumbFile = p.thumbnail || p.thumbnailPath;
          p.image = `${API_BASE}${thumbFile.startsWith("/") ? "" : "/"}${thumbFile}`;
        } else {
          p.image = PLACEHOLDER;
        }

        // ✅ host/creator name
        p.host = p.creator || "Unknown";
      });
    });
    $scope.categories = data;
  });

  // ✅ logout
  $scope.logout = function () {
    localStorage.removeItem("username");
    window.location.href = "slogin.html";
  };

  // ✅ filter by genre
  $scope.filterBy = function (genre) {
    $scope.selectedGenre = genre;
  };

  // ✅ custom search + genre filter
  $scope.customFilter = function (podcast) {
    const matchText =
      !$scope.searchText ||
      podcast.title.toLowerCase().includes($scope.searchText.toLowerCase());
    const matchGenre =
      !$scope.selectedGenre || podcast.genre === $scope.selectedGenre;
    return matchText && matchGenre;
  };

  // ✅ play podcast
  $scope.play = function (podcast) {
    $scope.currentPodcast = podcast;
    const audio = document.getElementById("audioPlayer");
    if (podcast.audioUrl) {
      audio.src = podcast.audioUrl;
      audio.play();
    } else {
      alert("Audio file not available for this podcast.");
    }
  };

  // ✅ AI summarizer redirect
  $scope.summarize = function (podcast) {
    localStorage.setItem("selectedPodcast", JSON.stringify(podcast));
    window.location.href = "summarizer.html";
  };
});
