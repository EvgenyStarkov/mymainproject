<?php

require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/Controller.php';
require_once  $_SERVER['DOCUMENT_ROOT'] . '/model/HomeModel.php';


class HomeController extends controller
{
    private $model;

    public function __construct($model)
    {
        $this->model = $model;
    }
    public  function index($path ,$params)
    {
        $data = $this->getData();
        $this->render($path,$data);
    }

    private function getData()
    {

        $user = [
            'id' => 0,
            'role' => 'guest'
        ];

        if (isset($_SESSION['userId'])) {
            $user =  $this->model->getUser($_SESSION['userId']);
        }

        $slides =  $this->model->getAllSlides();

        $preHits =  $this->model->getAllHits();
        $hits = [];
        foreach ($preHits as $h){
            $collection =  $this->model->getCollection($h['collection_id']);
            $content =  $this->model->getContentOnCollection($h['collection_id']);
            $hits[] = [
                'title' => $collection['title'],
                'text' => $h['text'],
                'background' => $h['background'],
                'mobile_background' => $h['mobile_background'],
                'content' => array_slice($content, 0, 7)
            ];

        }


        $preCollections =  $this->model->getAllCollections();
        $collections = [];

        foreach ($preCollections as $c){
            $content =    $this->model->getContentOnCollection($c['id']);
            $collections[] = [
                'title' => $c['title'],
                'content' => array_slice($content, 0, 7)
            ];

        }

        return [
           'user' => $user,
            'slides' => array_slice($slides, 0, 7) ,
            'hits' => array_slice($hits,0, 3) ,
            'collections' => $collections
        ];

    }

}

 ?>

