var app = angular.module('podApp', []);

// ✅ User Service
app.service('UserService', ["$http", function($http) {
  this.register = function(user) {
    return $http.post("http://localhost:5000/signup", user);
  };

  this.login = function(username, password) {
    return $http.post("http://localhost:5000/login", { username, password });
  };
}]);

// ✅ Navigation
app.factory('NavigationService', function() {
  return {
    goTo: function(filename) {
      window.location.href = "file:///C:/wt/" + filename;
    }
  };
});

// ✅ Signup Controller
app.controller('SignupController', ["UserService", "NavigationService", function(UserService, NavigationService) {
  var vm = this;
  vm.user = { role: 'listener' };

  vm.register = function() {
    UserService.register(vm.user).then(function(response) {
      if (response.data.success) {
        alert("Sign up successful!");
        NavigationService.goTo("slogin.html");
      } else {
        alert(response.data.message);
      }
    });
  };
}]);

// ✅ Login Controller
app.controller('LoginController', ["UserService", "NavigationService", function(UserService, NavigationService) {
  var vm = this;
  vm.user = {};

  vm.authenticate = function() {
    UserService.login(vm.user.username, vm.user.password).then(function(response) {
      if (response.data.success) {
        let validUser = response.data.user;
        localStorage.setItem("loggedInUser", JSON.stringify(validUser));
        alert("Welcome, " + validUser.username + "!");

        if (validUser.role === "creator") {
          NavigationService.goTo("creator.html");
        } else {
          NavigationService.goTo("playlist.html");
        }
      } else {
        alert("Invalid credentials. Please try again.");
      }
    });
  };
}]);

// ✅ Creator Dashboard Controller
app.controller('CreatorController', ["$scope", "$http", function($scope, $http) {
  const API_BASE = "http://localhost:5000";
  $scope.episodes = [];
  $scope.loggedInUser = JSON.parse(localStorage.getItem("loggedInUser"));

  if (!$scope.loggedInUser || $scope.loggedInUser.role !== "creator") {
    alert("Not authorized!");
    window.location.href = "slogin.html";
    return;
  }

  // Load Episodes
  function loadEpisodes() {
    $http.get(`${API_BASE}/episodes/creator/${$scope.loggedInUser._id}`).then(res => {
      $scope.episodes = res.data || [];
    });
  }

  // Upload Episode
  $scope.uploadEpisode = function() {
    const formData = new FormData();
    formData.append("title", $scope.newEpisode.title);
    formData.append("genre", $scope.newEpisode.genre);
    formData.append("description", $scope.newEpisode.description);
    formData.append("creator", $scope.loggedInUser._id);
    formData.append("audio", document.getElementById("audioFile").files[0]);
    if (document.getElementById("thumbnailFile").files[0]) {
      formData.append("thumbnail", document.getElementById("thumbnailFile").files[0]);
    }

    $http.post(`${API_BASE}/episodes/upload`, formData, {
      headers: { "Content-Type": undefined }
    }).then(res => {
      if (res.data.success) {
        alert("Episode uploaded!");
        $scope.newEpisode = {};
        loadEpisodes();
      } else {
        alert(res.data.message);
      }
    });
  };

  // Delete Episode
  $scope.deleteEpisode = function(id) {
    if (!confirm("Delete this episode?")) return;
    $http.delete(`${API_BASE}/episodes/${id}`).then(res => {
      if (res.data.success) {
        alert("Deleted!");
        loadEpisodes();
      }
    });
  };

  // Sort Episodes
  $scope.sortEpisodes = function(type) {
    $http.get(`${API_BASE}/episodes/creator/${$scope.loggedInUser._id}/sort/${type}`).then(res => {
      $scope.episodes = res.data || [];
    });
  };

  loadEpisodes();
}]);
