<?php

require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/HomeController.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/ContentController.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/ContentsController.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/CollectionController.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/AccauntController.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/AdminController.php';

class Router
{
    private $adminController;
    private $accauntController;
    private $contentController;
    private $contentsController;
    private $collectionController;
    private $homeController;

    public function __construct($adminController, $accauntController, $contentController, $contentsController, $collectionController, $homeController)
    {
        $this->adminController = $adminController;
        $this->accauntController = $accauntController;
        $this->contentController = $contentController;
        $this->contentsController = $contentsController;
        $this->collectionController = $collectionController;
        $this->homeController = $homeController;

    }

    private $routes = ['/views/home/','/views/content/' ,'/views/contents/', '/views/collection/', '/views/accaunt/', '/views/adminPanel/'];

    public function redirect(string $path, array $params)
    {
        $error404 = true;

        if($path === '/' || $path === ''){
            $path = '/views/home/';
        }

        foreach ($this->routes as $route) {

            if ($route === $path) {
                $currentController = $this->getController($path);
                $currentController->index($path, $params);
                $error404 = false;
            }

        }

        if ($error404) {
            $this->error404();
        }

    }

    private function getController($path)
    {
        switch ($path) {
            case '/views/home/';
                $controller = $this->homeController;
                break;
            case '/views/content/';
                $controller = $this->contentController;
                break;
            case '/views/contents/';
                $controller = $this->contentsController;
                break;
            case '/views/collection/';
                $controller = $this->collectionController;
                break;
            case '/views/accaunt/';
                $controller = new $this->accauntController;
                break;
            case '/views/adminPanel/';
                $controller = $this->adminController;
                break;
        }

        return $controller;
    }

    private function error404()
    {
        http_response_code(404);
        include $_SERVER['DOCUMENT_ROOT'] . '/views/404/index.php';
    }

}