var app = angular.module('podApp', ['ngAnimate']);

app.controller('MainController', function(PodcastService, NavigationService) {
  var vm = this;

  vm.header = "Discover Your Next Favorite Podcast";
  vm.subtext = "Explore a vast library of podcasts covering every topic imaginable, from true crime to comedy. Find your perfect listen today.";
  vm.podcasts = PodcastService.getAll();
  vm.searchText = '';

  vm.goToSignup = function() {
    NavigationService.goTo("ssignup.html");
  };

  vm.goToLogin = function() {
    NavigationService.goTo("slogin.html");
  };
});

app.service('PodcastService', function() {
  this.getAll = function() {
    return [
      {
        title: 'Voices of Change',
        description: 'Impactful Conversations',
        image: 'https://media.istockphoto.com/id/2189536949/photo/indian-asian-senior-father-and-son-bonding-over-coffee-while-walking-in-the-garden-family.jpg?s=1024x1024&w=is&k=20&c=mBi9vefCcj87R3H-evgjmnq5vsgAii3FAXAaP3ojl8k='
      },
      {
        title: 'Mindful Minutes',
        description: 'Mental Health & Clarity',
        image: 'https://media.istockphoto.com/id/1391844449/photo/man-drinking-water-stay-hydrated.jpg?s=1024x1024&w=is&k=20&c=7efp3ZI1s72wQKh9akRO_lPpZlTiU2XbgLfDzAPFtng='
      },
      {
        title: 'Creative Cast',
        description: 'Inspiring Creators',
        image: 'https://media.istockphoto.com/id/184313912/photo/businessman-examining-cube-at-desk-in-office.jpg?s=1024x1024&w=is&k=20&c=RmkN8LLcA7DQDxkofMwtfwBhINk1TEExPfVLzi0xZzY='
      },
      {
        title: 'TechTalks',
        description: 'Latest Tech Buzz',
        image: 'https://media.istockphoto.com/id/1306526412/photo/men-working-in-laptop-at-office.jpg?s=1024x1024&w=is&k=20&c=KDTOQ6yspqOVoxzkgmR8Hcu69LeiP_LMe2l3JRPtCQs='
      },
      {
        title: 'History Untold',
        description: 'Stories from the Past',
        image: 'https://media.istockphoto.com/id/2188006906/photo/a-mother-explaining-the-cultural-and-historical-significance-of-the-majestic-rajarani-temple.jpg?s=1024x1024&w=is&k=20&c=CvEtoxTxrV5mimsdXKb6Oyqvqdpq0M8C4xc9t1fY1RY='
      }
    ];
  };
});

app.factory('NavigationService', function() {
  return {
    goTo: function(page) {
      window.location.href = "file:///C:/wt/" + page;
    }
  };
});

app.directive('podCard', function() {
  return {
    restrict: 'E',
    scope: {
      data: '='
    },
    template: `
      <div class="card fade" ng-animate="'fade'">
        <img ng-src="{{data.image}}" alt="{{data.title}}">
        <p class="title">{{data.title | capitalize}}</p>
        <p class="desc">{{data.description}}</p>
      </div>
    `
  };
});

app.filter('capitalize', function() {
  return function(input) {
    return input ? input.charAt(0).toUpperCase() + input.slice(1) : '';
  };
});