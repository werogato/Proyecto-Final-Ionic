import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

export interface Deal {
    title: string;
    salePrice: string;
    normalPrice: string;
    dealID: string;
    storeID: string;
    steamRatingText?: string;
    steamRatingPercent?: string;
    thumb?: string;
    storeName?: string;
}

export interface Store {
    storeID: string;
    storeName: string;
    isActive: number;
    images: {
        banner: string;
        logo: string;
        icon: string;
    };
}

export interface StoreDeals {
    storeName: string;
    storeID: string;
    deals: Deal[];
}

@Injectable({ providedIn: 'root' })
export class DealsService {
    private apiBase = 'https://www.cheapshark.com/api/1.0';
    private cacheExpiry = 3 * 60 * 1000;

    constructor(private http: HttpClient) { }

    private isCacheValid(cacheKey: string): boolean {
        const cached = localStorage.getItem(cacheKey);
        if (!cached) return false;

        const data = JSON.parse(cached);
        const now = Date.now();
        return (now - data.timestamp) < this.cacheExpiry;
    }

    private getFromCache<T>(cacheKey: string): T | null {
        if (!this.isCacheValid(cacheKey)) {
            localStorage.removeItem(cacheKey);
            return null;
        }

        const cached = localStorage.getItem(cacheKey);
        if (cached) {
            const data = JSON.parse(cached);
            return data.value;
        }
        return null;
    }

    private saveToCache<T>(cacheKey: string, value: T): void {
        const data = {
            value: value,
            timestamp: Date.now()
        };
        localStorage.setItem(cacheKey, JSON.stringify(data));
    }

    getBestDeals(): Observable<Deal[]> {
        const cacheKey = 'bestDeals';
        const cached = this.getFromCache<Deal[]>(cacheKey);

        if (cached) {
            return new Observable(observer => {
                observer.next(cached);
                observer.complete();
            });
        }

        return this.http.get<Deal[]>(`${this.apiBase}/deals?pageSize=150&onSale=1`).pipe(
            map(deals => {
                this.saveToCache(cacheKey, deals);
                return deals;
            })
        );
    }

    getFreeGames(): Observable<Deal[]> {
        const cacheKey = 'freeGames';
        const cached = this.getFromCache<Deal[]>(cacheKey);

        if (cached) {
            return new Observable(observer => {
                observer.next(cached);
                observer.complete();
            });
        }

        return this.http.get<Deal[]>(`${this.apiBase}/deals?pageSize=100&onSale=1`).pipe(
            map(deals => {
                const freeDeals = deals.filter(deal => parseFloat(deal.salePrice) === 0);
                this.saveToCache(cacheKey, freeDeals);
                return freeDeals;
            })
        );
    }

    getSteamDeals(): Observable<Deal[]> {
        const cacheKey = 'steamDeals';
        const cached = this.getFromCache<Deal[]>(cacheKey);

        if (cached) {
            return new Observable(observer => {
                observer.next(cached);
                observer.complete();
            });
        }

        return this.http.get<Deal[]>(`${this.apiBase}/deals?storeID=1&pageSize=25&onSale=1`).pipe(
            map(deals => {
                this.saveToCache(cacheKey, deals);
                return deals;
            })
        );
    }

    getStores(): Observable<Store[]> {
        const cacheKey = 'stores';
        const cached = this.getFromCache<Store[]>(cacheKey);

        if (cached) {
            return new Observable(observer => {
                observer.next(cached);
                observer.complete();
            });
        }

        return this.http.get<Store[]>(`${this.apiBase}/stores`).pipe(
            map(stores => {
                this.saveToCache(cacheKey, stores);
                return stores;
            })
        );
    }

    getDealsByStores(): Observable<StoreDeals[]> {
        const cacheKey = 'dealsByStores';
        const cached = this.getFromCache<StoreDeals[]>(cacheKey);

        if (cached) {
            return new Observable(observer => {
                observer.next(cached);
                observer.complete();
            });
        }

        return this.getStores().pipe(
            switchMap(stores => {
                // Filtrar SOLO las tiendas más populares para evitar rate limiting
                // Si necesitas más, aumenta gradualmente
                const popularStoreIDs = ['7', '8', '25', '2', '3', '15', '21', '23', '27', '30'];
                const activeStores = stores.filter(s =>
                    s.isActive === 1 &&
                    s.storeID !== '1' && // Excluir Steam (tiene su carrusel)
                    popularStoreIDs.includes(s.storeID)
                );

                const requests = activeStores.map(store =>
                    this.http.get<Deal[]>(`${this.apiBase}/deals?storeID=${store.storeID}&pageSize=20&onSale=1`).pipe(
                        map(deals => ({
                            storeName: store.storeName,
                            storeID: store.storeID,
                            deals: deals.map(deal => ({ ...deal, storeName: store.storeName }))
                        }))
                    )
                );

                return forkJoin(requests);
            }),
            map(storeDeals => {
                this.saveToCache(cacheKey, storeDeals);
                return storeDeals;
            })
        );
    }

    searchGamePrices(title: string): Observable<any[]> {
        const cacheKey = `gamePrice_${title.toLowerCase().trim()}`;
        const cached = this.getFromCache<any[]>(cacheKey);

        if (cached) {
            return new Observable(observer => {
                observer.next(cached);
                observer.complete();
            });
        }

        const encodedTitle = encodeURIComponent(title);
        return this.http.get<any[]>(`${this.apiBase}/games?title=${encodedTitle}&limit=1`).pipe(
            switchMap(games => {
                if (games.length === 0) {
                    return new Observable(observer => {
                        observer.next([]);
                        observer.complete();
                    });
                }
                const gameID = games[0].gameID;
                return this.http.get<any>(`${this.apiBase}/games?id=${gameID}`);
            }),
            map(gameData => {
                if (!gameData || !gameData.deals) return [];
                const deals = gameData.deals;
                this.saveToCache(cacheKey, deals);
                return deals;
            })
        );
    }
}
