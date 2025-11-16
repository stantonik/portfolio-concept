/*
 * Router.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import Home from "../views/Home";
import Project from "../views/Project";
import { View } from "../views/View"

export type RouterCallback = (view: View) => void;

export class Router {
    private constructor() { }

    static onViewSwitch: RouterCallback;
    static homeView: Home = new Home();

    static handleRoute = (path: string) => {
        if (path.startsWith("/project")) {
            this.onViewSwitch(new Project());
        } else {
            this.onViewSwitch(this.homeView);
        }
    };
}
