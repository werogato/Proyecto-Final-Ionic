import { Component } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { NavController } from '@ionic/angular';

interface Deal {
  dealID: string;
  title: string;
  salePrice: string;
  normalPrice: string;
  thumb: string;
  storeID?: string;
}

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  routeOrder = ['categories', 'home', 'settings'];
  currentRouteIndex = 1;
  currentRoute = 'home';

  searchOpacity = 1;
  searchQuery: string | null | undefined = '';
  searchResults: Deal[] = [];
  showSearchResults = false;
  searchTimeout: any;

  showNotificationsModal = false;
  showProfileModal = false;

  constructor(private router: Router, private navCtrl: NavController) {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        const route = this.router.url.split('/')[1] || 'home';
        const newIndex = this.routeOrder.indexOf(route);
        if (newIndex >= 0) {
          this.currentRouteIndex = newIndex;
          this.currentRoute = route;
        }
      });
  }

  goTo(path: string) {
    const target = path.replace(/^\//, '');
    const newIndex = this.routeOrder.indexOf(target);

    if (newIndex === -1) {
      this.navCtrl.navigateForward(path);
      return;
    }

    if (newIndex > this.currentRouteIndex) {
      this.navCtrl.navigateForward(path);
    } else if (newIndex < this.currentRouteIndex) {
      this.navCtrl.navigateBack(path);
    } else {
      this.navCtrl.navigateRoot(path);
    }
  }

  isActive(route: string): boolean {
    return this.currentRoute === route;
  }

  onScroll(event: any) {
    const scrollTop = event.detail.scrollTop;
    this.searchOpacity = Math.max(0, 1 - scrollTop / 100);
  }

  openNotifications() {
    this.showNotificationsModal = true;
  }

  openProfile() {
    this.showProfileModal = true;
  }

  closeNotificationsModal() {
    this.showNotificationsModal = false;
  }

  closeProfileModal() {
    this.showProfileModal = false;
  }

  onSearchInput(event: any) {
    const query = event.detail.value || '';
    this.searchQuery = query;

    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }

    if (query.trim().length < 2) {
      this.searchResults = [];
      this.showSearchResults = false;
      return;
    }

    this.searchTimeout = setTimeout(() => {
      this.performSearch(query);
    }, 300);
  }

  onSearchFocus() {
    if (this.searchQuery && this.searchQuery.trim().length >= 2) {
      this.showSearchResults = true;
    }
  }

  onSearchBlur() {
    setTimeout(() => {
      this.showSearchResults = false;
    }, 200);
  }

  performSearch(query: string) {
    const lowerQuery = query.toLowerCase().trim();
    const allDeals: Deal[] = [];

    const cacheKeys = ['bestDeals', 'freeGames', 'steamDeals', 'dealsByStores'];

    cacheKeys.forEach(key => {
      const cached = localStorage.getItem(key);
      if (cached) {
        try {
          const data = JSON.parse(cached);
          if (data.value) {
            if (key === 'dealsByStores') {
              data.value.forEach((store: any) => {
                if (store.deals) {
                  allDeals.push(...store.deals);
                }
              });
            } else {
              allDeals.push(...data.value);
            }
          }
        } catch (e) {
          console.error('Error parsing cache:', e);
        }
      }
    });

    const uniqueDeals = new Map<string, Deal>();
    allDeals.forEach(deal => {
      if (deal.title.toLowerCase().includes(lowerQuery)) {
        uniqueDeals.set(deal.dealID, deal);
      }
    });

    this.searchResults = Array.from(uniqueDeals.values()).slice(0, 10);
    this.showSearchResults = this.searchResults.length > 0;
  }

  calculateDiscount(salePrice: string, normalPrice: string): number {
    const sale = parseFloat(salePrice);
    const normal = parseFloat(normalPrice);
    if (normal === 0) return 0;
    return Math.round(((normal - sale) / normal) * 100);
  }

  openGameDetail(deal: Deal) {
    this.showSearchResults = false;
    this.searchQuery = '';

    localStorage.setItem('selectedDealFromSearch', JSON.stringify(deal));

    if (this.currentRoute !== 'home') {
      this.goTo('/home');
    } else {
      window.dispatchEvent(new CustomEvent('openDealFromSearch'));
    }
  }
}
