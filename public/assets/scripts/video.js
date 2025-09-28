console.log('video script started');

// Защита от ошибок расширений браузера
window.addEventListener('error', (event) => {
    if (event.message && event.message.includes('Could not establish connection')) {
        event.preventDefault();
        console.warn('Extension-related error suppressed');
    }
    return true;
});

(function() {
    // Основные элементы
    const playerContainer = document.querySelector('.video-player');
    const video = playerContainer ? playerContainer.querySelector('.video-player__video') : null;
    const playBtn = playerContainer ? playerContainer.querySelector('.play') : null;
    const progressBar = playerContainer ? playerContainer.querySelector('.progress input') : null;
    const timeDisplay = playerContainer ? playerContainer.querySelector('.time') : null;
    const volumeIcon = playerContainer ? playerContainer.querySelector('.audio img') : null;
    const volumeBar = playerContainer ? playerContainer.querySelector('.audio input') : null;
    const fullscreenBtn = playerContainer ? playerContainer.querySelector('.full-scrin') : null;
    const controls = playerContainer ? playerContainer.querySelector('.video-player__controls') : null;
    const seriasSelect = playerContainer ? playerContainer.querySelectorAll('.video-player__serias') : null;

    // Элементы для героя
    const heroFilmBtn = document.querySelector('.hero__info-link');
    const heroFilm = document.querySelector('.hero__info');
    const heroFilm2 = document.querySelector('.hero__film-background');

    // Элементы для серий
    const seasonSelect = document.getElementById('seasonSelect');
    const episodeSelect = document.getElementById('episodeSelect');

    // Иконки
    const icons = {
        play: '/assets/icons/Play.svg',
        pause: '/assets/icons/Pause.svg',
        sound: '/assets/icons/Sound.svg',
        mute: '/assets/icons/Mute.svg',
        fullscreen: '/assets/icons/Full Screen.svg',
        exitFullscreen: '/assets/icons/Normal Screen.svg'
    };

    // Переменные состояния
    let lastVolume = 1;
    let controlsTimeout;
    let isMouseMoving = false;
    let mouseMoveTimer;
    let seasonsData = {};
    let currentEpisode = null;
    let isAutoOpening = false;

    // --- COOKIE PLAYBACK VARIABLES ---
    const COOKIE_PREFIX = 'megafilms_';
    const COOKIE_DAYS = 365;
    let autosaveInterval = null;

    // Ключи для куки
    const COOKIE_KEYS = {
        // Позиции для всех видео (формат: {videoId: {time: number, episodeId: number, seasonId: number}})
        ALL_POSITIONS: COOKIE_PREFIX + 'all_positions',
        // Последнее просмотренное видео
        LAST_VIDEO: COOKIE_PREFIX + 'last_video',
        // Последний сериал и эпизод
        LAST_SERIES: COOKIE_PREFIX + 'last_series'
    };

    // Функции для генерации ID на основе параметров URL
    function getCurrentVideoId() {
        const urlParams = new URLSearchParams(window.location.search);
        const contentId = urlParams.get('id');
        const contentType = urlParams.get('type');

        // Для сериалов используем ID эпизода
        if (window.__videoPlayerCurrentEpisode && window.__videoPlayerCurrentEpisode.id !== undefined) {
            return 'episode_' + String(window.__videoPlayerCurrentEpisode.id);
        }

        // Для одиночных видео используем комбинацию id и type из URL параметров
        if (contentId && contentType) {
            // Декодируем тип контента и создаем безопасный ключ
            const decodedType = decodeURIComponent(contentType).replace(/[^a-zA-Z0-9]/g, '_');
            return `video_${contentId}_${decodedType}`;
        }

        // Резервный вариант (на случай отсутствия параметров)
        return 'video_' + window.location.pathname.replace(/[^a-zA-Z0-9]/g, '_');
    }

    function getCurrentSeriesId() {
        const urlParams = new URLSearchParams(window.location.search);
        const contentId = urlParams.get('id');
        const contentType = urlParams.get('type');

        // Используем комбинацию id и type из URL параметров как ID сериала
        if (contentId && contentType) {
            const decodedType = decodeURIComponent(contentType).replace(/[^a-zA-Z0-9]/g, '_');
            return `series_${contentId}_${decodedType}`;
        }

        // Резервный вариант
        return 'series_' + window.location.pathname.replace(/[^a-zA-Z0-9]/g, '_');
    }

    // Инициализация плеера
    function initPlayer() {
        if (!video) return;

        // Начальные значения
        video.currentTime = 0;
        updateTimeDisplay();
        showControls();
        hideControlsAfterTimeout();

        if (volumeBar) {
            volumeBar.min = 0;
            volumeBar.max = 1;
            volumeBar.step = 0.01;
            volumeBar.value = video.volume;
        }

        updateVolumeIcon();

        // Привязка обработчиков для сезонов и серий
        if (seasonSelect && episodeSelect) {
            seasonSelect.addEventListener('change', function() {
                updateEpisodesForSeason(this.value);
                if (seasonsData[this.value] && seasonsData[this.value].length > 0) {
                    const episode = seasonsData[this.value][0];
                    setCurrentEpisode(episode, false); // false - не сохраняем позицию при переключении сезона
                }
            });

            episodeSelect.addEventListener('change', function() {
                const season = seasonSelect.value;

                if (!seasonsData[season] || !Array.isArray(seasonsData[season])) {
                    console.error(`Данные для сезона ${season} не найдены`);
                    return;
                }

                const episodeId = parseInt(this.value);
                const episode = seasonsData[season].find(ep => ep.id === episodeId);

                if (episode) {
                    setCurrentEpisode(episode, false); // false - не сохраняем позицию при переключении эпизода
                }
            });
        }
    }

    // Функции для работы с сериалами
    function initSeriesData(seriesData) {
        seasonsData = {};

        if (seriesData.seasons) {
            for (const seasonKey in seriesData.seasons) {
                seasonsData[seasonKey] = seriesData.seasons[seasonKey].map(ep => ({
                    ...ep,
                    season: String(ep.season)
                }));
            }
        } else if (seriesData.episodes) {
            seriesData.episodes.forEach(episode => {
                const seasonKey = String(episode.season);
                if (!seasonsData[seasonKey]) {
                    seasonsData[seasonKey] = [];
                }
                seasonsData[seasonKey].push({
                    ...episode,
                    season: seasonKey
                });
            });
        }

        window.__videoPlayerSeasonsData = seasonsData;

        if (seasonSelect) {
            seasonSelect.innerHTML = '';

            const sortedSeasons = Object.keys(seasonsData).sort((a, b) => parseInt(a) - parseInt(b));

            sortedSeasons.forEach(season => {
                const option = document.createElement('option');
                option.value = season;
                option.textContent = `Сезон ${season}`;
                seasonSelect.appendChild(option);
            });

            if (sortedSeasons.length > 0) {
                const firstSeason = sortedSeasons[0];

                // Восстанавливаем последний просмотренный сезон и эпизод для этого сериала
                const seriesId = getCurrentSeriesId();
                const lastSeriesData = getLastSeriesData(seriesId);

                let seasonToLoad = firstSeason;
                let episodeToLoad = seasonsData[firstSeason][0];

                if (lastSeriesData && lastSeriesData.seasonId && lastSeriesData.episodeId) {
                    const savedSeason = String(lastSeriesData.seasonId);
                    const savedEpisodeId = lastSeriesData.episodeId;

                    if (seasonsData[savedSeason]) {
                        const savedEpisode = seasonsData[savedSeason].find(ep => ep.id === savedEpisodeId);
                        if (savedEpisode) {
                            seasonToLoad = savedSeason;
                            episodeToLoad = savedEpisode;
                        }
                    }
                }

                updateEpisodesForSeason(seasonToLoad);
                setCurrentEpisode(episodeToLoad, false); // false - не сохраняем при инициализации
            }
        }
    }

    function updateEpisodesForSeason(season) {
        if (!episodeSelect) return;

        episodeSelect.innerHTML = '';

        if (seasonsData[season]) {
            seasonsData[season].forEach(episode => {
                const option = document.createElement('option');
                option.value = episode.id;
                option.textContent = `Серия ${episode.number}`;

                if (currentEpisode && currentEpisode.id === episode.id) {
                    option.selected = true;
                }

                episodeSelect.appendChild(option);
            });
        } else {
            const option = document.createElement('option');
            option.value = '0';
            option.textContent = 'Нет доступных серий';
            episodeSelect.appendChild(option);
        }
    }

    function setCurrentEpisode(episode, savePosition = true) {
        if (!video) return;

        // Сохраняем позицию текущего эпизода перед переключением
        if (savePosition && currentEpisode) {
            saveVideoPosition();
        }

        window.__videoPlayerCurrentEpisode = episode;
        currentEpisode = episode;

        const wasPlaying = !video.paused;
        const currentTime = video.currentTime;

        if (episode.video) {
            video.src = episode.video;
            video.load();
        } else {
            console.error('URL видео не указан для эпизода', episode);
            return;
        }

        video.onloadeddata = () => {
            // Восстанавливаем позицию для нового эпизода
            restoreVideoPosition();

            if (wasPlaying) {
                video.play().catch(e => console.error('Ошибка воспроизведения:', e));
            }
            updatePlayButton();
            showControls();
        };

        video.onerror = () => {
            console.error('Ошибка загрузки видео:', episode.video);
        };

        if (seasonSelect && episode.season) {
            seasonSelect.value = episode.season;
        }
        if (episodeSelect && episode.id) {
            episodeSelect.value = episode.id;
        }

        if (episode.season) {
            updateEpisodesForSeason(episode.season);
        }

        // Сохраняем информацию о последнем просмотренном эпизоде
        saveLastSeriesData();
    }

    // Основные функции плеера
    function updateVolumeIcon() {
        if (!volumeIcon || !video) return;
        volumeIcon.src = (video.volume === 0) ? icons.mute : icons.sound;
    }

    function showControls() {
        if (!controls) return;

        controls.style.opacity = '1';
        controls.style.pointerEvents = 'auto';

        if (seriasSelect) {
            seriasSelect.forEach(el => {
                el.style.opacity = '1';
                el.style.pointerEvents = 'auto';
            });
        }

        resetControlsTimer();
    }

    function hideControls() {
        if (!controls) return;

        controls.style.opacity = '0';

        if (seriasSelect) {
            seriasSelect.forEach(el => {
                el.style.opacity = '0';
            });
        }

        setTimeout(() => {
            controls.style.pointerEvents = 'none';
            if (seriasSelect) {
                seriasSelect.forEach(el => {
                    el.style.pointerEvents = 'none';
                });
            }
        }, 150);
    }

    function resetControlsTimer() {
        clearTimeout(controlsTimeout);
        controlsTimeout = setTimeout(hideControls, 3000);
    }

    function hideControlsAfterTimeout() {
        if (!controls) return;
        controlsTimeout = setTimeout(hideControls, 3000);
    }

    function togglePlay() {
        if (!video) return;

        if (video.paused) {
            video.play().catch(e => console.error('Ошибка воспроизведения:', e));
        } else {
            video.pause();
        }
        updatePlayButton();
        showControls();
    }

    function updatePlayButton() {
        if (!playBtn || !video) return;
        playBtn.innerHTML = video.paused
            ? `<img src="${icons.play}" alt="Play">`
            : `<img src="${icons.pause}" alt="Pause">`;
    }

    function updateProgress() {
        if (!progressBar || !video || isNaN(video.duration) || video.duration <= 0) return;
        const percent = (video.currentTime / video.duration) * 100;
        progressBar.value = percent;
    }

    function updateTimeDisplay() {
        if (!timeDisplay || !video) return;
        const minutes = Math.floor(video.currentTime / 60);
        const seconds = Math.floor(video.currentTime % 60);
        timeDisplay.textContent = `${padZero(minutes)}:${padZero(seconds)}`;
    }

    function padZero(num) {
        return num.toString().padStart(2, '0');
    }

    function toggleFullscreen() {
        if (!playerContainer) return;

        if (!document.fullscreenElement) {
            if (playerContainer.requestFullscreen) {
                playerContainer.requestFullscreen()
                    .then(() => {
                        if (fullscreenBtn) {
                            fullscreenBtn.innerHTML = `<img src="${icons.exitFullscreen}" alt="Exit Fullscreen">`;
                        }
                    })
                    .catch(e => console.error('Ошибка полноэкранного режима:', e));
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen()
                    .then(() => {
                        if (fullscreenBtn) {
                            fullscreenBtn.innerHTML = `<img src="${icons.fullscreen}" alt="Fullscreen">`;
                        }
                    })
                    .catch(e => console.error('Ошибка выхода из полноэкранного режима:', e));
            }
        }
        showControls();
    }

    // --- COOKIE FUNCTIONS ---
    function setCookie(name, value, days) {
        const expires = new Date(Date.now() + days * 864e5).toUTCString();
        document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
    }

    function getCookie(name) {
        const pairs = document.cookie ? document.cookie.split('; ') : [];
        for (const p of pairs) {
            const [k, v] = p.split('=');
            if (decodeURIComponent(k) === name) return decodeURIComponent(v || '');
        }
        return null;
    }

    function getAllPositions() {
        try {
            const data = getCookie(COOKIE_KEYS.ALL_POSITIONS);
            return data ? JSON.parse(data) : {};
        } catch (e) {
            console.error('Ошибка парсинга позиций:', e);
            return {};
        }
    }

    function saveAllPositions(positions) {
        try {
            setCookie(COOKIE_KEYS.ALL_POSITIONS, JSON.stringify(positions), COOKIE_DAYS);
        } catch (e) {
            console.error('Ошибка сохранения позиций:', e);
        }
    }

    function saveVideoPosition() {
        if (!video || isNaN(video.currentTime)) return;

        const videoId = getCurrentVideoId();
        const positions = getAllPositions();
        const currentTime = Math.floor(video.currentTime);

        positions[videoId] = {
            time: currentTime,
            timestamp: Date.now()
        };

        // Для сериалов сохраняем также информацию о сезоне и эпизоде
        if (currentEpisode) {
            positions[videoId].episodeId = currentEpisode.id;
            positions[videoId].seasonId = currentEpisode.season;
            positions[videoId].seriesId = getCurrentSeriesId();
        }

        saveAllPositions(positions);

        // Сохраняем последнее просмотренное видео
        setCookie(COOKIE_KEYS.LAST_VIDEO, videoId, COOKIE_DAYS);
    }

    function restoreVideoPosition() {
        if (!video) return;

        const videoId = getCurrentVideoId();
        const positions = getAllPositions();
        const savedData = positions[videoId];

        if (!savedData || !savedData.time) return;

        const sec = parseInt(savedData.time, 10);
        if (isNaN(sec) || sec <= 0) return;

        const applyTime = () => {
            if (!isNaN(video.duration) && sec < video.duration - 0.5) {
                video.currentTime = sec;
                console.log('Восстановлена позиция:', sec, 'секунд');
            }
        };

        if (video.readyState >= 1) {
            applyTime();
        } else {
            const onMeta = () => {
                video.removeEventListener('loadedmetadata', onMeta);
                applyTime();
            };
            video.addEventListener('loadedmetadata', onMeta);
        }
    }

    function getLastSeriesData(seriesId) {
        try {
            const data = getCookie(COOKIE_KEYS.LAST_SERIES);
            const allData = data ? JSON.parse(data) : {};
            return allData[seriesId] || null;
        } catch (e) {
            console.error('Ошибка парсинга данных сериала:', e);
            return null;
        }
    }

    function saveLastSeriesData() {
        if (!currentEpisode) return;

        try {
            const seriesId = getCurrentSeriesId();
            const data = getCookie(COOKIE_KEYS.LAST_SERIES);
            const allData = data ? JSON.parse(data) : {};

            allData[seriesId] = {
                episodeId: currentEpisode.id,
                seasonId: currentEpisode.season,
                timestamp: Date.now()
            };

            setCookie(COOKIE_KEYS.LAST_SERIES, JSON.stringify(allData), COOKIE_DAYS);
        } catch (e) {
            console.error('Ошибка сохранения данных сериала:', e);
        }
    }

    function startAutoSave() {
        stopAutoSave();
        autosaveInterval = setInterval(saveVideoPosition, 5000);
    }

    function stopAutoSave() {
        if (autosaveInterval) {
            clearInterval(autosaveInterval);
            autosaveInterval = null;
        }
    }

    function openPlayerModal(isAutomatic = false) {
        const modal = document.querySelector('.video-player');
        if (!modal) return;

        if (getComputedStyle(modal).display === 'none' || modal.hidden) {
            modal.style.display = 'flex';

            const hf = document.querySelector('.hero__info');
            const hf2 = document.querySelector('.hero__film-background');
            if (hf) hf.style.display = 'none';
            if (hf2) hf2.style.display = 'none';

            window.scrollTo({ top: 0, left: 0 });

            // Восстанавливаем позицию при открытии модального окна
            setTimeout(() => {
                restoreVideoPosition();
            }, 100);
        }

        if (isAutomatic) {
            isAutoOpening = true;
            setTimeout(() => {
                isAutoOpening = false;
            }, 2000);
        }
    }

    function shouldAutoOpenPlayer() {
        const lastVideoId = getCookie(COOKIE_KEYS.LAST_VIDEO);
        const currentVideoId = getCurrentVideoId();

        return lastVideoId === currentVideoId;
    }

    // Привязка обработчиков событий
    function setupEventListeners() {
        // Кнопка героя
        if (heroFilmBtn && heroFilm && heroFilm2) {
            heroFilmBtn.addEventListener('click', () => {
                if (heroFilm) heroFilm.style.display = 'none';
                if (heroFilm2) heroFilm2.style.display = 'none';
                if (playerContainer) {
                    playerContainer.style.display = 'flex';
                }
                window.scrollTo({top: 0, left: 0});

                // Восстанавливаем позицию при ручном открытии
                setTimeout(() => {
                    restoreVideoPosition();
                }, 100);
            });
        }

        // Основные элементы управления
        if (playBtn) playBtn.addEventListener('click', togglePlay);
        if (video) {
            video.addEventListener('click', togglePlay);
            video.addEventListener('timeupdate', () => {
                updateProgress();
                updateTimeDisplay();
            });
            video.addEventListener('ended', handleVideoEnded);
            video.addEventListener('loadedmetadata', initPlayer);
            video.addEventListener('error', (e) => {
                console.error('Ошибка видео:', video.error);
            });
        }

        if (progressBar) {
            progressBar.addEventListener('input', () => {
                if (!video || isNaN(video.duration)) return;
                const time = (progressBar.value * video.duration) / 100;
                video.currentTime = time;
                showControls();
            });
        }

        if (volumeBar) {
            volumeBar.addEventListener('input', () => {
                if (!video) return;
                video.volume = volumeBar.value;
                updateVolumeIcon();
            });
        }

        if (volumeIcon) {
            volumeIcon.addEventListener('click', () => {
                if (!video) return;
                if (video.volume > 0) {
                    lastVolume = video.volume;
                    video.volume = 0;
                    if (volumeBar) volumeBar.value = 0;
                } else {
                    video.volume = lastVolume;
                    if (volumeBar) volumeBar.value = lastVolume;
                }
                updateVolumeIcon();
            });
        }

        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', toggleFullscreen);
        }

        if (playerContainer) {
            playerContainer.addEventListener('mousemove', () => {
                if (!isMouseMoving) {
                    showControls();
                    isMouseMoving = true;
                }

                clearTimeout(mouseMoveTimer);
                mouseMoveTimer = setTimeout(() => {
                    isMouseMoving = false;
                }, 100);
                resetControlsTimer();
            });
        }

        // Обработка клавиатуры
        document.addEventListener('keydown', (e) => {
            const filmSection = document.querySelector('.hero.film');
            if (!filmSection || !video) return;

            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;

            switch (e.code) {
                case 'Space':
                    togglePlay();
                    e.preventDefault();
                    break;
                case 'ArrowRight':
                    video.currentTime += 5;
                    showControls();
                    break;
                case 'ArrowLeft':
                    video.currentTime -= 5;
                    showControls();
                    break;
                case 'ArrowUp':
                    video.volume = Math.min(1, video.volume + 0.05);
                    if (volumeBar) volumeBar.value = video.volume;
                    updateVolumeIcon();
                    showControls();
                    break;
                case 'ArrowDown':
                    video.volume = Math.max(0, video.volume - 0.05);
                    if (volumeBar) volumeBar.value = video.volume;
                    updateVolumeIcon();
                    showControls();
                    break;
                case 'KeyF':
                    toggleFullscreen();
                    break;
                case 'KeyM':
                    if (volumeIcon) volumeIcon.click();
                    showControls();
                    break;
                case 'KeyN':
                    goToNextEpisode();
                    break;
                case 'KeyP':
                    goToPreviousEpisode();
                    break;
            }
        });

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && fullscreenBtn) {
                fullscreenBtn.innerHTML = `<img src="${icons.fullscreen}" alt="Fullscreen">`;
            }
        });
    }

    function handleVideoEnded() {
        updatePlayButton();
        goToNextEpisode();
    }

    function goToNextEpisode() {
        if (!currentEpisode || !seasonsData) return;

        const season = String(currentEpisode.season);

        if (!seasonsData[season]) {
            console.error(`Сезон ${season} не найден при переходе к следующей серии`);
            return;
        }

        const currentIndex = seasonsData[season].findIndex(ep => ep.id === currentEpisode.id);

        if (currentIndex < seasonsData[season].length - 1) {
            saveVideoPosition();
            setCurrentEpisode(seasonsData[season][currentIndex + 1]);
        } else {
            const seasons = Object.keys(seasonsData).sort((a, b) => parseInt(a) - parseInt(b));
            const currentSeasonIndex = seasons.indexOf(season);

            if (currentSeasonIndex < seasons.length - 1) {
                const nextSeason = seasons[currentSeasonIndex + 1];
                if (seasonsData[nextSeason] && seasonsData[nextSeason].length > 0) {
                    saveVideoPosition();
                    setCurrentEpisode(seasonsData[nextSeason][0]);
                }
            } else {
                video.currentTime = 0;
                updatePlayButton();
                showControls();
            }
        }
    }

    function goToPreviousEpisode() {
        if (!currentEpisode || !seasonsData) return;

        const season = String(currentEpisode.season);

        if (!seasonsData[season]) {
            console.error(`Сезон ${season} не найден при переходе к предыдущей серии`);
            return;
        }

        const currentIndex = seasonsData[season].findIndex(ep => ep.id === currentEpisode.id);

        if (currentIndex > 0) {
            saveVideoPosition();
            setCurrentEpisode(seasonsData[season][currentIndex - 1]);
        } else {
            const seasons = Object.keys(seasonsData).sort((a, b) => parseInt(a) - parseInt(b));
            const currentSeasonIndex = seasons.indexOf(season);

            if (currentSeasonIndex > 0) {
                const prevSeason = seasons[currentSeasonIndex - 1];
                const prevSeasonEpisodes = seasonsData[prevSeason];
                if (prevSeasonEpisodes && prevSeasonEpisodes.length > 0) {
                    saveVideoPosition();
                    setCurrentEpisode(prevSeasonEpisodes[prevSeasonEpisodes.length - 1]);
                }
            } else {
                video.currentTime = 0;
                updatePlayButton();
                showControls();
            }
        }
    }

    // Инициализация при загрузке
    document.addEventListener('DOMContentLoaded', () => {
        setupEventListeners();

        // Автоматическая инициализация при изменении класса hero
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'class') {
                    const hero = document.querySelector('.hero');
                    if (hero && hero.classList.contains('film')) {
                        initPlayer();

                        if (window.seriesData) {
                            initSeriesData(window.seriesData);
                        }

                        // Автоматически открываем плеер если это последнее просмотренное видео
                        if (shouldAutoOpenPlayer() && !isAutoOpening) {
                            setTimeout(() => {
                                openPlayerModal(true);
                            }, 500);
                        }
                    }
                }
            });
        });

        const hero = document.querySelector('.hero');
        if (hero) {
            observer.observe(hero, { attributes: true });
        }

        // Ручная инициализация, если уже на странице фильма
        const filmPage = document.querySelector('.hero.film');
        if (filmPage) {
            initPlayer();

            if (window.seriesData) {
                initSeriesData(window.seriesData);
            }

            // Автоматически открываем плеер если это последнее просмотренное видео
            if (shouldAutoOpenPlayer() && !isAutoOpening) {
                setTimeout(() => {
                    openPlayerModal(true);
                }, 500);
            }
        }

        // Подключаем сохранение/восстановление
        if (video) {
            video.addEventListener('loadeddata', () => {
                restoreVideoPosition();
                startAutoSave();
            });

            video.addEventListener('pause', saveVideoPosition);
            window.addEventListener('beforeunload', saveVideoPosition);

            startAutoSave();
        }
    });

    let wasPlaying = false;

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            wasPlaying = !video.paused;
            if (wasPlaying) video.pause();
        } else if (wasPlaying) {
            video.play();
        }
    });

    const speedControl = document.querySelector('.video-player__controls-select');
    if (speedControl) {
        speedControl.addEventListener('change', function() {
            if (video) {
                video.playbackRate = parseFloat(this.value);
            }
        });
    }

    // API для внешнего доступа
    window.videoPlayerAPI = {
        initSeriesData,
        setCurrentEpisode,
        openPlayerModal,
        saveVideoPosition,
        restoreVideoPosition
    };
})();