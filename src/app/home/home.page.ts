import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { DealsService, Deal, StoreDeals } from '../services/deals.service';
import { NewsService, NewsArticle } from '../services/news.service';
import { register } from 'swiper/element/bundle';

register();

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit, OnDestroy {
  bestDeals: Deal[] = [];
  freeGames: Deal[] = [];
  steamDeals: Deal[] = [];
  storeDeals: StoreDeals[] = [];
  news: NewsArticle[] = [];
  favorites: Deal[] = [];
  stores: any[] = [];

  loadingDeals = false;
  loadingNews = false;
  loadingPriceComparison = false;

  errorDeals: string | null = null;
  errorNews: string | null = null;

  activeView: string = 'ofertas';

  showModal = false;
  selectedDeal: Deal | null = null;
  priceComparison: any[] = [];

  constructor(
    private dealsService: DealsService,
    private newsService: NewsService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadDeals();
    this.loadNews();
    this.loadFavorites();
    this.loadStores();
    this.checkForSelectedDeal();

    window.addEventListener('openDealFromSearch', () => {
      this.checkForSelectedDeal();
    });
  }

  checkForSelectedDeal() {
    const dealJson = localStorage.getItem('selectedDealFromSearch');
    if (dealJson) {
      try {
        const deal = JSON.parse(dealJson);
        localStorage.removeItem('selectedDealFromSearch');
        this.activeView = 'ofertas';

        setTimeout(() => {
          this.openDealDetails(deal);
        }, 300);
      } catch (e) {
        console.error('Error parsing selected deal:', e);
      }
    }
  }

  ngOnDestroy() {
    window.removeEventListener('openDealFromSearch', () => { });
  }

  loadDeals() {
    this.loadingDeals = true;
    this.errorDeals = null;

    this.dealsService.getBestDeals().subscribe({
      next: (deals) => {
        const allDeals = deals || [];
        this.bestDeals = this.getTopDeals(allDeals, 10);
        this.loadingDeals = false;
      },
      error: (err) => {
        console.error('Error fetching best deals', err);
        this.errorDeals = 'No se pudieron cargar las ofertas.';
        this.loadingDeals = false;
      },
    });

    this.dealsService.getFreeGames().subscribe({
      next: (deals) => {
        this.freeGames = deals || [];
      },
      error: (err) => {
        console.error('Error fetching free games', err);
      },
    });

    this.dealsService.getSteamDeals().subscribe({
      next: (deals) => {
        this.steamDeals = deals || [];
      },
      error: (err) => {
        console.error('Error fetching Steam deals', err);
      },
    });

    this.dealsService.getDealsByStores().subscribe({
      next: (storeDeals) => {
        this.storeDeals = storeDeals || [];
      },
      error: (err) => {
        console.error('Error fetching store deals', err);
      },
    });
  }

  loadNews() {
    this.loadingNews = true;
    this.errorNews = null;
    this.newsService.getVideoGameNews('es', 10).subscribe({
      next: (articles) => {
        this.news = articles || [];
        this.loadingNews = false;
      },
      error: (err) => {
        console.error('Error fetching news', err);
        this.errorNews = 'No se pudieron cargar las noticias.';
        this.loadingNews = false;
      },
    });
  }

  doRefresh(event: any) {
    this.loadDeals();
    this.loadNews();
    setTimeout(() => event.target.complete(), 500);
  }

  setView(view: string) {
    this.activeView = view;
  }

  calculateDiscount(salePrice: string, normalPrice: string): number {
    const sale = parseFloat(salePrice);
    const normal = parseFloat(normalPrice);
    if (normal === 0) return 0;
    return Math.round(((normal - sale) / normal) * 100);
  }

  getTopDeals(deals: Deal[], count: number): Deal[] {
    const seenFirstWords = new Set<string>();
    return deals
      .map(deal => ({
        ...deal,
        discount: this.calculateDiscount(deal.salePrice, deal.normalPrice)
      }))
      .sort((a, b) => b.discount - a.discount)
      .filter(deal => {
        const firstWord = deal.title.toLowerCase().trim().split(/\s+/)[0];
        if (seenFirstWords.has(firstWord)) {
          return false;
        }
        seenFirstWords.add(firstWord);
        return true;
      })
      .slice(0, count);
  }

  openDealDetails(deal: Deal) {
    this.selectedDeal = deal;
    this.showModal = true;
    this.priceComparison = [];
    this.loadingPriceComparison = true;

    this.dealsService.searchGamePrices(deal.title).subscribe({
      next: (deals) => {
        this.priceComparison = deals || [];
        this.loadingPriceComparison = false;
      },
      error: (err) => {
        console.error('Error loading price comparison', err);
        this.loadingPriceComparison = false;
      }
    });
  }

  closeModal() {
    this.showModal = false;
    this.selectedDeal = null;
    this.priceComparison = [];
  }

  loadFavorites() {
    const favoritesJson = localStorage.getItem('favorites');
    if (favoritesJson) {
      this.favorites = JSON.parse(favoritesJson);
    }
  }

  saveFavorites() {
    localStorage.setItem('favorites', JSON.stringify(this.favorites));
  }

  isFavorite(deal: Deal): boolean {
    return this.favorites.some(fav => fav.dealID === deal.dealID);
  }

  toggleFavorite(deal: Deal) {
    const index = this.favorites.findIndex(fav => fav.dealID === deal.dealID);
    if (index >= 0) {
      this.favorites.splice(index, 1);
    } else {
      this.favorites.push(deal);
    }
    this.saveFavorites();
  }

  loadStores() {
    this.dealsService.getStores().subscribe({
      next: (stores) => {
        this.stores = stores || [];
      },
      error: (err) => {
        console.error('Error loading stores', err);
      }
    });
  }

  getStoreName(storeID: string): string {
    const store = this.stores.find(s => s.storeID === storeID);
    return store ? store.storeName : `Tienda ${storeID}`;
  }

  getRatingStars(percent: string): string[] {
    const percentage = parseFloat(percent);
    const stars: string[] = [];
    const rating = (percentage / 100) * 5;

    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(rating)) {
        stars.push('star');
      } else if (i === Math.ceil(rating) && rating % 1 >= 0.5) {
        stars.push('star-half');
      } else {
        stars.push('star-outline');
      }
    }

    return stars;
  }
}
