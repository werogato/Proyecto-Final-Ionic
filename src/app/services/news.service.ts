import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface NewsArticle {
    title: string;
    link: string;
    pubDate: string;
    description?: string;
    source?: string;
}

@Injectable({ providedIn: 'root' })
export class NewsService {
    private rss2jsonApi = 'https://api.rss2json.com/v1/api.json';
    private googleNewsRssES = 'https://news.google.com/rss/search?q=juegos+video&hl=es&gl=ES&ceid=ES:es';
    private googleNewsRssEN = 'https://news.google.com/rss/search?q=video+games';

    constructor(private http: HttpClient) { }

    getVideoGameNews(language: 'es' | 'en' = 'es', count: number = 10): Observable<NewsArticle[]> {
        const rssUrl = language === 'es' ? this.googleNewsRssES : this.googleNewsRssEN;
        const url = `${this.rss2jsonApi}?rss_url=${encodeURIComponent(rssUrl)}&count=${count}`;

        return this.http.get<any>(url).pipe(
            map(response => {
                if (response && response.items) {
                    return response.items.map((item: any) => ({
                        title: item.title || 'Sin título',
                        link: item.link || '',
                        pubDate: item.pubDate || '',
                        description: item.description || '',
                        source: item.author || 'Google News'
                    }));
                }
                return [];
            })
        );
    }
}
