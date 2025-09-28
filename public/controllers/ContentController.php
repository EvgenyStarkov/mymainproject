<?php


require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/Controller.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/ContentModel.php';

class ContentController extends Controller
{
    private $model;

    public function __construct($model)
    {
        $this->model = $model;
    }
    public function index($path, $params)
    {
        $data = $this->getData($params);
        $this->addToDB($params, $data);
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
            $user =$this->model->getUser($_SESSION['userId']);
        }

        if (isset($params['id'])) { // Изменена проверка на отсутствие $params['id'], чтобы не вызывало ошибку при неверном переходе

            $video = $this->model->getContent($params['id']);
            $contentType = $video['type'];

            $pageTitle = 'MEGAFILMS || ' . mb_strtoupper($video['title']);

            if ($contentType == 'музыкальный клип') {
                $heroType = 'clip';
            } else {
                $heroType = 'film';
            }

            $userContentSubscriptions = $this->model->getUserContentSubscriptions($user['id'], $video['id']);
            $contentSubscriptions = $this->model->getContentSubscriptions($video['id']);

            $members = $this->model->getMembersByContent($video['id']);

            $recommendations = $this->model->getContentRecommendations($video['id']);

            $preComments = $this->model->getContentComments($video['id']);


            $comments = [];

            foreach ($preComments as $cm) {
                $commentsAuthor = $this->model->getUser($cm['user_id']);

                $comments[] = [
                    'commentsAuthor' => $commentsAuthor,
                    'content' => $cm['content']
                ];

            }

            $data = [
                'user' => $user,
                'contentType' => $contentType,
                'video' => $video,
                'pageTitle' => $pageTitle,
                'heroType' => $heroType,
                'userContentSubscriptions' => $userContentSubscriptions,
                'contentSubscriptions' => $contentSubscriptions,
                'members' => $members,
                'recommendations' => $recommendations,
                'comments' => $comments
            ];

            if ($contentType === 'сериал') {
                $episodes = $this->model->getContentEpisodes($video['id']);

                // Формируем сезоны с строковыми ключами
                $seasons = [];
                foreach ($episodes as $episode) {
                    $seasonKey = (string)$episode['season']; // Ключ как строка
                    if (!isset($seasons[$seasonKey])) {
                        $seasons[$seasonKey] = [];
                    }
                    $seasons[$seasonKey][] = $episode;

                    // Получаем первый эпизод
                    $firstEpisode = reset($episodes) ?: [
                        'video' => '',
                        'season' => '1', // Сезон как строка
                        'number' => 1,
                        'id' => 0
                    ];

                    print_r($firstEpisode);

                    $data['seasons'] = $seasons;
                    $data['episodes'] = $episodes;
                    $data['firstEpisode'] = $firstEpisode;

                }

            }

            return $data;

        } else return [];

    }

    private function addToDB($params, $data)
    {

        if (isset($params['comContent'])) {
            $this->model->addComment($data['user']['id'], $data['video']['id'], $params['comContent']);
        }

        // Генерируем ключ только по ID
        $contentKey = isset($params['episode_id']) ? 'episode_' . $params['episode_id'] : 'video_' . $data['video']['id'];

        // Создаем отдельную куку для отслеживания просмотров
        $viewCookieName = 'content_viewed_' . $contentKey;

        // Если куки просмотра нет - добавляем просмотр и создаем куку
        if (!isset($_COOKIE[$viewCookieName])) {
            $this->model->updateViews($data['video']['id']);
            // Устанавливаем куку на 1 год
            setcookie($viewCookieName, '1', time() + (365 * 24 * 60 * 60), '/');
        }
    }

}