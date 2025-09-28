<?php

require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/Controller.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/AccauntModel.php';

class AccauntController extends Controller
{

    private $model;

    public function __construct($model)
    {
        $this->model = $model;
    }

    public function index($path, $params)
    {
        $data = $this->getData($params);
        $this->render($path, $data);
    }

    private function getData($params)
    {

        $user = [
            'id' => 0,
            'role' => 'guest'
        ];

        if (isset($_SESSION['userId'])) {
            $user =  $this->model->getUser($_SESSION['userId']);

            $preSubscriptions =  $this->model->getUserSubscriptions($user['id']);
            $subscriptions = [];


            foreach ($preSubscriptions as $sb) {
                $date =  $this->model->getUserSubscriptionExpirationDate($user['id'], $sb['id']);

                $subscriptions[] = [
                    'id' => $sb['id'],
                    'date' => $date,
                    'title' => $sb['title'],
                    'description' => $sb['description'],
                    'price' => $sb['price'],
                    'valid_until' => $sb['valid_until']
                ];

            }

            $suggestedSubscriptions =  $this->model->getAvailableSubscriptions($user['id']);

            return [
                'user' => $user,
                'subscriptions' => $subscriptions,
                'suggestedSubscriptions' => $suggestedSubscriptions
            ];
        } else {
            return [
                'user' => $user
            ];
        }



    }

}