<?php

require_once $_SERVER['DOCUMENT_ROOT'] . '/controllers/Controller.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/AdminModel.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/ContentModel.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/ContentsModel.php';
require_once $_SERVER['DOCUMENT_ROOT'] . '/model/HomeModel.php';

class AdminController extends Controller
{
    private $adminModel;
    private $contentModel;
    private $contentsModel;
    private $homeModel;

    public function __construct($adminModel, $contentModel, $contentsModel, $homeModel)
    {
        $this->adminModel = $adminModel;
        $this->contentModel = $contentModel;
        $this->contentsModel = $contentsModel;
        $this->homeModel = $homeModel;
    }

    public function index($path, $params)
    {
        $data = $this->getData($params);

        if ($data['user']['role'] == 'admin') {
            $this->addToDB($params);
            $data = $this->getData();
            $this->render($path, $data);

            if (isset($params['adminReHomeVideoSubmit'])) {
                $this->uploadFile('adminReHomeVideo');
            }


        } else {
            $this->error404();
        }
    }

    private function getData()
    {
        $user = [
            'id' => 0,
            'role' => 'guest'
        ];

        if (isset($_SESSION['userId'])) {
            $user =$this->adminModel->getUser($_SESSION['userId']);
        }

        $preContent = $this->adminModel->getAllContent();
        $content = [];

        foreach ($preContent as $c) {
            $contentGenres = implode(' ,', json_decode($c['genres']));

            // Получаем участников для этого контента
            $contentMembers = $this->adminModel->getContentMembers($c['id']);
            $memberNames = array_column($contentMembers, 'name');
            $memberIds = array_column($contentMembers, 'id');

            $content[] = [
                'id' => $c['id'],
                'title' => $c['title'],
                'description' => $c['description'],
                'trailer' => $c['trailer'],
                'video' => $c['video'],
                'views' => $c['views'],
                'rating' => $c['rating'],
                'year' => $c['year'],
                'country' => $c['country'],
                'cover' => $c['cover'],
                'type' => $c['type'],
                'genres' => $contentGenres,
                'members' => implode(' ,', $memberNames), // Строка с именами участников
                'memberIds' => $memberIds // Массив с ID участников
            ];
        }

        $episodes = $this->adminModel->getAllEpisodes();
        $series = $this->contentsModel->getAllContentOnType('сериал');
        $preCollections = $this->homeModel->getAllCollections();
        $collections = [];

        foreach ($preCollections as $c) {
            $collectionContent = $this->adminModel->getContentOnCollection($c['id']);
            $contentId = array_column($collectionContent, 'id');
            $collectionContent = array_column($collectionContent, 'title');
            $collectionContent = array_filter($collectionContent);
            $collectionContent = implode(' ,', $collectionContent);
            $collections[] = [
                'id' => $c['id'],
                'title' => $c['title'],
                'content' => $collectionContent,
                'contentId' => $contentId
            ];
        }

        // Получаем всех участников для секции управления участниками
        $allMembers = $this->adminModel->getAllMembers();

        $advertising = $this->homeModel->getAllHits();
        $heroSlides = $this->homeModel->getAllSlides();
        $subscriptions = $this->adminModel->getAllSubscriptions();

        return [
            'user' => $user,
            'content' => $content,
            'episodes' => $episodes,
            'series' => $series,
            'collections' => $collections,
            'advertising' => $advertising,
            'heroSlides' => $heroSlides,
            'subscriptions' => $subscriptions,
            'allMembers' => $allMembers // Добавляем всех участников
        ];
    }

    private function uploadFile($inputName)
    {
        if (empty($_FILES[$inputName])) {
            return null;
        }

        $file = $_FILES[$inputName];
        if ($file['error'] !== UPLOAD_ERR_OK) {
            return null;
        }

        $mimeType = $file['type'];
        $basePath = strpos($mimeType, 'image/') === 0 ? '/assets/image/' : '/assets/video/';

        $uploadDir = $_SERVER['DOCUMENT_ROOT'] . $basePath;

        $filename = basename($file['name']);

        echo $filename;

        if ($inputName === 'adminReHomeVideo') {
            $filename = 'HomeBackground.mp4';
        }

        $targetPath = $uploadDir . $filename;

        return move_uploaded_file($file['tmp_name'], $targetPath) ? $basePath . $filename : null;

    }

    private function error404()
    {
        http_response_code(404);
        include $_SERVER['DOCUMENT_ROOT'] . '/views/404/index.php';
    }

    private function contentHandler($params)
    {
        if (isset($params['adminAddContent'])) {
            $preGenres = $params['adminAddGenresContent'];
            $genres = explode(',', $preGenres);
            $genres = array_map('trim', $genres);
            $genres = array_filter($genres);
            $genres = array_values($genres);
            $genres = json_encode($genres, JSON_UNESCAPED_UNICODE);
            $this->adminModel->addContent(
                $params['adminAddTitleContent'],
                $params['adminAddDescriptionContent'],
                $this->uploadFile('adminAddTrailerContent'),
                $this->uploadFile('adminAddVideoContent'),
                $params['adminAddRatingContent'],
                $params['adminAddYearContent'],
                $params['adminAddCountryContent'],
                $this->uploadFile('adminAddCoverContent'),
                $genres,
                $params['adminAddTypeContent']
            );
        } else {
            if (isset($params['adminReContent'])) {
                $trailer = $this->contentModel->getContent($params['adminReIdContent'])['trailer'];
                $uploadTrailer = $this->uploadFile('adminReTrailerContent');
                if (isset($uploadTrailer)) {
                    $trailer = $uploadTrailer;
                }
                $video = $this->contentModel->getContent($params['adminReIdContent'])['video'];
                $uploadVideo = $this->uploadFile('adminReVideoContent');
                if (isset($uploadVideo)) {
                    $video = $uploadVideo;
                }
                $cover = $this->contentModel->getContent($params['adminReIdContent'])['cover'];
                $uploadCover = $this->uploadFile('adminReCoverContent');
                if (isset($uploadCover)) {
                    $cover = $uploadCover;
                }
                $preGenres = $params['adminReGenresContent'];
                $genres = explode(',', $preGenres);
                $genres = array_map('trim', $genres);
                $genres = array_filter($genres);
                $genres = array_values($genres);
                $genres = json_encode($genres, JSON_UNESCAPED_UNICODE);
                $this->adminModel->reContent(
                    $params['adminReTitleContent'],
                    $params['adminReDescriptionContent'],
                    $trailer,
                    $video,
                    $params['adminReRatingContent'],
                    $params['adminReYearContent'],
                    $params['adminReCountryContent'],
                    $cover,
                    $genres,
                    $params['adminReTypeContent'],
                    $params['adminReIdContent']
                );
            } else {
                if (isset($params['adminDeleteContent'])) {
                    $this->adminModel->deleteContent($params['adminReIdContent']);
                }
            }
        }
    }

    private function episodeHandler($params)
    {
        if (isset($params['adminAddEpisode'])) {
            $this->adminModel->addEpisode(
                $params['adminAddNumberEpisode'],
                $params['adminAddSeasonEpisode'],
                $this->uploadFile('adminAddVideoEpisode'),
                $params['adminAddSeriesEpisode']

            );
        } else {
            if (isset($params['adminReEpisode'])) {
                $video =  $this->adminModel->getEpisode($params['adminReIdEpisode'])['video'];
                $uploadVideo = $this->uploadFile('adminReVideoEpisode');
                if (isset($uploadVideo)) {
                    $video = $uploadVideo;
                }
                $this->adminModel->reEpisode($params['adminReNumberEpisode'], $params['adminReSeasonEpisode'], $video, $params['adminReContentIdEpisode'], $params['adminReIdEpisode']);
            } else {
                if (isset($params['adminDeleteEpisode'])) {;
                    $this->adminModel->deleteEpisode($params['adminReIdEpisode']);
                }
            }
        }
    }

    private function collectionHandler($params)
    {
        if (isset($params['adminAddCollection'])) {
            $this->adminModel->addCollection(
                $params['adminAddTitleCollection']
            );
        } else {
            if (isset($params['adminReCollection'])) {
                $this->adminModel->reCollection($params['adminReTitleCollection'], $params['adminReIdCollection']);
            } else {
                if (isset($params['adminDeleteCollection'])) {
                    $this->adminModel->deleteCollection($params['adminReIdCollection']);
                } else {
                    if (isset($params['adminAddContentToCollection'])) {
                        $collectionId = isset($params['adminAddContentToCollectionOne']) ? (int)$params['adminAddContentToCollectionOne'] : 0;
                        $contentId = isset($params['adminAddContentToCollectionTwo']) ? (int)$params['adminAddContentToCollectionTwo'] : 0;
                        if ($collectionId > 0 && $contentId > 0) {
                            if (method_exists( $this->adminModel, 'isContentInCollection')) {
                                if (! $this->adminModel->isContentInCollection($collectionId, $contentId)) {
                                    $this->adminModel->addContentToCollection($collectionId, $contentId);
                                } else {
                                    if (session_status() !== PHP_SESSION_ACTIVE) session_start();
                                    $_SESSION['admin_message'] = 'Контент уже добавлен в выбранную коллекцию';
                                }
                            } else {
                                $this->adminModel->addContentToCollection($collectionId, $contentId);
                            }
                        }
                    }

                    if (isset($params['adminRemoveContentFromCollection'])) {
                        $collectionId = isset($params['adminRemoveCollectionId']) ? (int)$params['adminRemoveCollectionId'] : 0;
                        $contentId = isset($params['adminRemoveContentId']) ? (int)$params['adminRemoveContentId'] : 0;
                        if ($collectionId > 0 && $contentId > 0 && method_exists( $this->adminModel, 'removeContentFromCollection')) {
                            $this->adminModel->removeContentFromCollection($collectionId, $contentId);
                        }
                    }
                }
            }
        }
    }

    private function collectionAdvertisingHandler($params)
    {
        if (isset($params['adminAddAdvertising'])) {
            $this->adminModel->addAdvertising(
                $this->uploadFile('adminAddBackgroundAdvertising'),
                $this->uploadFile('adminAddMobileBackgroundAdvertising'),
                $params['adminAddTextAdvertising'],
                $params['adminAddCollectionAdvertising']
            );
        } else {
            if (isset($params['adminReAdvertising'])) {
                $ad =  $this->adminModel->getAdvertising($params['adminReIdAdvertising']);

                $background = $ad['background'];
                $uploadBackground = $this->uploadFile('adminReBackgroundAdvertising');
                if (isset($uploadBackground)) {
                    $background = $uploadBackground;
                }

                $mobileBackground = $ad['mobile_background'];
                $uploadMobileBackground = $this->uploadFile('adminReMobileBackgroundAdvertising');
                if (isset($uploadMobileBackground)) {
                    $mobileBackground = $uploadMobileBackground;
                }

                $this->adminModel->updateAdvertising(
                    $params['adminReIdAdvertising'],
                    $background,
                    $mobileBackground,
                    $params['adminReTextAdvertising'],
                    $params['adminReCollectionAdvertising']
                );
            } else {
                if (isset($params['adminDeleteAdvertising'])) {
                    $this->adminModel->deleteAdvertising($params['adminReIdAdvertising']);
                }
            }
        }
    }

    private function heroSlideHandler($params)
    {
        if (isset($params['adminAddHeroSlide'])) {
            $slideContentId = $params['adminAddContentHeroSlide'];
            if ($slideContentId == 0) {
                $slideContentId = null;
            }
            $this->adminModel->addHeroSlide(
                $params['adminAddTitleHeroSlide'],
                $params['adminAddTextHeroSlide'],
                $this->uploadFile('adminAddVideoHeroSlide'),
                $slideContentId
            );
        } else {
            if (isset($params['adminReHeroSlide'])) {
                $slide =  $this->adminModel->getHeroSlide($params['adminReIdHeroSlide']);

                $video = $slide['video'];
                $uploadVideo = $this->uploadFile('adminReVideoHeroSlide');
                if (isset($uploadVideo)) {
                    $video = $uploadVideo;
                }

                $this->adminModel->updateHeroSlide(
                    $params['adminReIdHeroSlide'],
                    $params['adminReTitleHeroSlide'],
                    $params['adminReTextHeroSlide'],
                    $video,
                    $params['adminReContentHeroSlide']
                );
            } else {
                if (isset($params['adminDeleteHeroSlide'])) {
                    $this->adminModel->deleteHeroSlide($params['adminReIdHeroSlide']);
                }
            }
        }
    }

    private function subscriptionsHandler($params)
    {
        if (isset($params['adminAddSubscription'])) {
            $this->adminModel->addSubscription(
                $params['adminAddTitleSubscription'],
                $params['adminAddDescriptionSubscription'],
                $params['adminAddPriceSubscription']
            );
        } else {
            if (isset($params['adminReSubscription'])) {
                $this->adminModel->updateSubscription(
                    $params['adminReIdSubscription'],
                    $params['adminReTitleSubscription'],
                    $params['adminReDescriptionSubscription'],
                    $params['adminRePriceSubscription']
                );
            } else {
                if (isset($params['adminDeleteSubscription'])) {

                    $this->adminModel->deleteSubscription($params['adminReIdSubscription']);

                } else {
                    if (isset($params['adminAddContentToSubscription'])) {
                        $subscriptionId = $params['adminAddContentToSubscriptionOne'];
                        $contentId = $params['adminAddContentToSubscriptionTwo'];

                        if ($subscriptionId > 0 && $contentId > 0) {
                            if (! $this->adminModel->isContentInSubscription($subscriptionId, $contentId)) {
                                $this->adminModel->addContentToSubscription($subscriptionId, $contentId);
                            } else {
                                if (session_status() !== PHP_SESSION_ACTIVE) session_start();
                                $_SESSION['admin_message'] = 'Контент уже добавлен в выбранную подписку';
                            }
                        }
                    } else {
                        if (isset($params['adminRemoveContentFromSubscription'])) {
                            $subscriptionId = (int)$params['adminRemoveSubscriptionId'];
                            $contentId = (int)$params['adminRemoveContentId'];

                            if ($subscriptionId > 0 && $contentId > 0) {
                                $this->adminModel->removeContentFromSubscription($subscriptionId, $contentId);
                            }
                        }
                    }
                }
            }
        }
    }

    private function memberHandler($params)
    {
        if (isset($params['adminAddMember'])) {
            $this->adminModel->addMember(
                $params['adminAddNameMember'],
                $this->uploadFile('adminAddPhotoMember')
            );
        } else {
            if (isset($params['adminReMember'])) {
                $member =  $this->adminModel->getMember($params['adminReIdMember']);

                $photo = $member['photo'];
                $uploadPhoto = $this->uploadFile('adminRePhotoMember');
                if (isset($uploadPhoto)) {
                    $photo = $uploadPhoto;
                }

                $this->adminModel->updateMember(
                    $params['adminReIdMember'],
                    $params['adminReNameMember'],
                    $photo
                );
            } else {
                if (isset($params['adminDeleteMember'])) {
                    $this->adminModel->deleteMember($params['adminReIdMember']);
                } else {
                    if (isset($params['adminAddMemberToContent'])) {
                        $contentId = $params['adminAddMemberToContentOne'];
                        $memberId = $params['adminAddMemberToContentTwo'];

                        if ($contentId > 0 && $memberId > 0) {
                            if (! $this->adminModel->isMemberInContent($contentId, $memberId)) {
                                echo 'ddd';
                                $this->adminModel->addMemberToContent($contentId, $memberId);
                            } else {
                                if (session_status() !== PHP_SESSION_ACTIVE) session_start();
                                $_SESSION['admin_message'] = 'Участник уже добавлен в этот контент';
                            }
                        }
                    } else {
                        if (isset($params['adminRemoveMemberFromContent'])) {
                            $contentId = (int)$params['adminRemoveContentId'];
                            $memberId = (int)$params['adminRemoveMemberId'];

                            if ($contentId > 0 && $memberId > 0) {
                                $this->adminModel->removeMemberFromContent($contentId, $memberId);
                            }
                        }
                    }
                }
            }
        }
    }

    private function addToDB($params)
    {

        $this->contentHandler($params);
        $this->episodeHandler($params);
        $this->collectionHandler($params);
        $this->collectionAdvertisingHandler($params);
        $this->heroSlideHandler($params);
        $this->subscriptionsHandler($params);
        $this->memberHandler($params);

    }
}