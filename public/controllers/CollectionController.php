<?php

require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/Controller.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/Model.php';

class CollectionController extends Controller
{
    private $model;

    public function __construct($model)
    {
        $this->model = $model;
    }
    public  function index($path ,$params)
    {
        $data = $this->getData($params);
        $this->render($path,$data);
    }

    private function getData($params)
    {

        $user = [
            'id' => 0,
            'role' => 'guest'
        ];

        if (isset($_SESSION['userId'])) {
            $user = $this->model->getUser($_SESSION['userId']);
        }

if(isset($params['id'])) { // Добавлена проверка на отсутствие $params['type'], чтобы не вызывало ошибку при неверном переходе
    $collection = $this->model->getCollection($params['id']);
    $content = $this->model->getContentOnCollection($params['id']);
    $pageTitle = $collection['title'];

    return [
        'user' => $user,
        'collection' => $collection,
        'pageTitle' => $pageTitle,
        'content' => $content
    ];

} else {

    return [];

}

    }

}