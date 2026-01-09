import { RouteReuseStrategy, ActivatedRouteSnapshot, DetachedRouteHandle } from '@angular/router';

/**
 * Estrategia de reutilización de rutas personalizada
 * Mantiene los componentes en memoria al navegar entre tabs
 * Evita que se recarguen los datos desde la API
 */
export class CustomRouteReuseStrategy implements RouteReuseStrategy {
    private storedRoutes = new Map<string, DetachedRouteHandle>();

    shouldDetach(route: ActivatedRouteSnapshot): boolean {
        // Guardar los componentes de home, tab2 y tab3
        return route.routeConfig?.path === 'home' ||
            route.routeConfig?.path === 'tab2' ||
            route.routeConfig?.path === 'tab3';
    }

    store(route: ActivatedRouteSnapshot, handle: DetachedRouteHandle | null): void {
        if (handle && route.routeConfig?.path) {
            this.storedRoutes.set(route.routeConfig.path, handle);
        }
    }

    shouldAttach(route: ActivatedRouteSnapshot): boolean {
        return !!route.routeConfig?.path && !!this.storedRoutes.get(route.routeConfig.path);
    }

    retrieve(route: ActivatedRouteSnapshot): DetachedRouteHandle | null {
        if (!route.routeConfig?.path) return null;
        return this.storedRoutes.get(route.routeConfig.path) || null;
    }

    shouldReuseRoute(future: ActivatedRouteSnapshot, curr: ActivatedRouteSnapshot): boolean {
        return future.routeConfig === curr.routeConfig;
    }
}
