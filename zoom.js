// =========================================
// ZOOM+ NAS IMAGENS DOS POSTS
// =========================================
const postImages = document.querySelectorAll('article.post img');

postImages.forEach(img => {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', function () {
        this.classList.toggle('zoomed');

        if (this.classList.contains('zoomed')) {
            let overlay = document.createElement('div');
            overlay.id = 'zoom-overlay';
            overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.7); z-index: 999;';
            document.body.appendChild(overlay);

            overlay.addEventListener('click', function () {
                img.classList.remove('zoomed');
                this.remove();
            });
        } else {
            let overlay = document.getElementById('zoom-overlay');
            if (overlay) overlay.remove();
        }
    });
});

// =========================================
// PINS INTERATIVOS NO MAPA
// =========================================
const mapDiv = document.querySelector('div.map');
if (mapDiv) {
    const spots = [
        { top: '26%', left: '42%', tip: 'Spotted: Serena van der Woodsen no Central Park' },
        { top: '48%', left: '72%', tip: 'Spotted: Lily em apuros no Upper East Side' },
        { top: '76%', left: '62%', tip: 'Spotted: Chuck Bass de volta a Manhattan' }
    ];

    spots.forEach(spot => {
        const pin = document.createElement('div');
        pin.className = 'map-pin';
        pin.style.top = spot.top;
        pin.style.left = spot.left;
        pin.title = spot.tip;

        pin.addEventListener('click', () => {
            alert(`📍 GOSSIP GIRL LIVE MAP:\n${spot.tip}`);
        });

        mapDiv.appendChild(pin);
    });
}

// =========================================
// ÁUDIO LOCAL (INTRO + PLAYLIST) & PLAYER Y2K
// =========================================
document.addEventListener('DOMContentLoaded', () => {
    sessionStorage.removeItem('gg_entered');

    // ----- PLAYLIST -----
    const TRACKS = [
        { title: 'gossip girl theme', src: './assets/audios/gg theme.mp3' },
        { title: 'what goes around comes around - justin timberlake', src: './assets/audios/what goes around comes around - justin timberlake.mp3' },
        { title: 'young folks - peter bjorn and john', src: './assets/audios/young folks - peter bjorn and john.mp3' },
        { title: 'the way i are - timbaland', src: './assets/audios/the way i are - timbaland.mp3' },
        { title: 'glamorous - fergie', src: './assets/audios/glamorous - fergie.mp3' },
        { title: 'shut up and drive - rihanna', src: './assets/audios/shut up and drive - rihanna.mp3' },
        { title: 'promiscuous - nelly furtado', src: './assets/audios/promiscuous - nelly furtado.mp3' }
    ];
    let trackIndex = 0;

    const introAudio = document.getElementById('gg-audio-intro');
    const themeAudio = document.getElementById('gg-audio-theme');

    const overlay = document.getElementById('gg-entrance-overlay');
    const enterBtn = document.getElementById('gg-enter-btn');
    const actionArea = document.getElementById('gg-action-area');
    const loadingArea = document.getElementById('gg-loading-area');
    const progressFill = document.getElementById('gg-progress-fill');
    const loadingText = document.getElementById('gg-loading-text');

    const audioWidget = document.getElementById('gg-audio-widget');
    const volDownBtn = document.getElementById('gg-vol-down');
    const volUpBtn = document.getElementById('gg-vol-up');
    const playPauseBtn = document.getElementById('gg-play-pause');
    const volDisplay = document.getElementById('gg-vol-display');
    const volumeSlider = document.getElementById('gg-volume-slider');

    const cdDisc = document.getElementById('gg-cd-disc');
    const songTitle = document.getElementById('gg-song-title');
    const songText = songTitle ? songTitle.querySelector('.gg-song-text') : null;

    const wheelMenuBtn = document.getElementById('gg-wheel-menu');
    const playlistModal = document.getElementById('gg-playlist-modal');
    const playlistCloseBtn = document.getElementById('gg-playlist-close');
    const playlistList = document.getElementById('gg-playlist-list');
    const wheelPrevBtn = document.getElementById('gg-wheel-prev');
    const wheelNextBtn = document.getElementById('gg-wheel-next');
    const wheelPlayBtn = document.getElementById('gg-wheel-play');
    const wheelCenterBtn = document.getElementById('gg-wheel-center');
    const barPrevBtn = document.getElementById('gg-bar-prev');
    const barNextBtn = document.getElementById('gg-bar-next');

    let currentVolume = 0.5;
    let introEnded = false;
    let userClickedEnter = false;
    let finishSequenceStarted = false;

    if (introAudio) {
        introAudio.volume = 0.85;
        introAudio.loop = false;
        introAudio.muted = false;
    }

    if (themeAudio) {
        themeAudio.volume = currentVolume;
        // com uma única música ela repete; com várias, passa para a próxima ao terminar
        themeAudio.loop = TRACKS.length === 1;
    }

    // ----- UI -----
    function updateVolumeUI() {
        const pct = Math.round(currentVolume * 100);
        if (volDisplay) volDisplay.textContent = `${pct}%`;
        if (themeAudio) themeAudio.volume = currentVolume;
        if (volumeSlider) {
            volumeSlider.value = pct;
            volumeSlider.style.setProperty('--pct', `${pct}%`);
        }
    }

    function updatePlayPauseUI() {
        if (!themeAudio) return;
        const isPaused = themeAudio.paused;

        if (playPauseBtn) {
            playPauseBtn.title = isPaused ? 'Tocar música' : 'Pausar música';
            playPauseBtn.classList.toggle('is-paused', isPaused);
        }
        if (cdDisc) {
            cdDisc.classList.toggle('spinning', !isPaused);
        }
        if (songTitle) {
            songTitle.classList.toggle('paused', isPaused);
        }
    }

    // Título correndo para a esquerda (estilo iPod antigo)
    function updateTitle(text) {
        if (!songText) return;
        songText.textContent = text;
        songText.style.animation = 'none';
        void songText.offsetWidth; // reinicia a animação
        songText.style.animation = '';
        songText.style.animationDuration = `${Math.max(6, songText.offsetWidth / 40)}s`;
    }

    // ----- PLAYLIST -----
    function renderPlaylist() {
        if (!playlistList) return;
        playlistList.innerHTML = '';

        TRACKS.forEach((track, idx) => {
            const li = document.createElement('li');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `gg-playlist-item${idx === trackIndex ? ' is-active' : ''}`;
            btn.title = track.title;

            const span = document.createElement('span');
            span.className = 'gg-playlist-item-text';
            span.textContent = `${idx + 1}. ${track.title}`;

            btn.appendChild(span);

            btn.addEventListener('mouseenter', () => {
                const cs = getComputedStyle(btn);
                const innerWidth = btn.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
                const overflow = span.scrollWidth - innerWidth;
                if (overflow > 0) {
                    const extra = Math.ceil(overflow) + 4;
                    const duration = Math.max(0.35, extra / 55);
                    span.style.setProperty('--scroll-x', `${extra}px`);
                    span.style.setProperty('--scroll-dur', `${duration}s`);
                } else {
                    span.style.setProperty('--scroll-x', '0px');
                    span.style.setProperty('--scroll-dur', '0.15s');
                }
            });

            btn.addEventListener('mouseleave', () => {
                span.style.setProperty('--scroll-x', '0px');
                span.style.setProperty('--scroll-dur', '0.35s');
            });

            btn.addEventListener('click', () => {
                loadTrack(idx, true);
            });

            li.appendChild(btn);
            playlistList.appendChild(li);
        });
    }

    function togglePlaylistModal(forceState) {
        if (!playlistModal) return;
        const shouldOpen = typeof forceState === 'boolean'
            ? forceState
            : playlistModal.classList.contains('gg-playlist-hidden');

        if (shouldOpen) {
            renderPlaylist();
            playlistModal.classList.remove('gg-playlist-hidden');
        } else {
            playlistModal.classList.add('gg-playlist-hidden');
        }
    }

    function loadTrack(index, autoplay) {
        trackIndex = (index + TRACKS.length) % TRACKS.length;
        const track = TRACKS[trackIndex];

        if (themeAudio) {
            if (themeAudio.getAttribute('src') !== track.src) {
                themeAudio.src = track.src;
                themeAudio.load();
            } else {
                themeAudio.currentTime = 0;
            }
            if (autoplay) themeAudio.play().catch(() => {});
        }

        updateTitle(track.title);
        updatePlayPauseUI();
        renderPlaylist();
    }

    function nextTrack() {
        loadTrack(trackIndex + 1, true);
    }

    function prevTrack() {
        // se já passou de 3s, volta ao começo da mesma música; senão, vai para a anterior
        if (themeAudio && themeAudio.currentTime > 3) {
            themeAudio.currentTime = 0;
            if (themeAudio.paused) themeAudio.play().catch(() => {});
            return;
        }
        loadTrack(trackIndex - 1, true);
    }

    function togglePlayPause() {
        if (!themeAudio) return;
        if (themeAudio.paused) {
            themeAudio.play().catch(() => {});
        } else {
            themeAudio.pause();
        }
        updatePlayPauseUI();
    }

    function decreaseVolume() {
        currentVolume = Math.max(0, Number((currentVolume - 0.1).toFixed(2)));
    
    // ----- ARRASTAR PLAYER PELA TELA -----
    const playerStage = audioWidget ? audioWidget.querySelector('.gg-player-stage') : null;
    if (audioWidget && playerStage) {
        let isDragging = false;
        let startPointerX = 0;
        let startPointerY = 0;
        let startLeft = 0;
        let startTop = 0;

        playerStage.addEventListener('pointerdown', (e) => {
            // Não inicia arrasto ao clicar nos botões, no slider de volume ou na playlist
            if (e.target.closest('button, input, .gg-playlist-modal')) return;
            if (e.button !== undefined && e.button !== 0) return;

            const rect = audioWidget.getBoundingClientRect();
            isDragging = true;
            startPointerX = e.clientX;
            startPointerY = e.clientY;
            startLeft = rect.left;
            startTop = rect.top;

            audioWidget.style.left = `${startLeft}px`;
            audioWidget.style.top = `${startTop}px`;
            audioWidget.style.right = 'auto';
            audioWidget.style.bottom = 'auto';
            audioWidget.classList.add('gg-dragging');

            playerStage.setPointerCapture(e.pointerId);
        });

        playerStage.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startPointerX;
            const dy = e.clientY - startPointerY;

            const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
            const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
            const nextLeft = Math.min(maxLeft, Math.max(0, startLeft + dx));
            const nextTop = Math.min(maxTop, Math.max(0, startTop + dy));

            audioWidget.style.left = `${nextLeft}px`;
            audioWidget.style.top = `${nextTop}px`;
        });

        function stopDragging(e) {
            if (!isDragging) return;
            isDragging = false;
            audioWidget.classList.remove('gg-dragging');
            if (e && playerStage.hasPointerCapture(e.pointerId)) {
                playerStage.releasePointerCapture(e.pointerId);
            }
        }

        playerStage.addEventListener('pointerup', stopDragging);
        playerStage.addEventListener('pointercancel', stopDragging);

        // Mantém o player dentro da tela se a janela for redimensionada
        window.addEventListener('resize', () => {
            if (audioWidget.style.left) {
                const currentLeft = parseFloat(audioWidget.style.left) || 0;
                const currentTop = parseFloat(audioWidget.style.top) || 0;
                const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
                const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
                audioWidget.style.left = `${Math.min(maxLeft, Math.max(0, currentLeft))}px`;
                audioWidget.style.top = `${Math.min(maxTop, Math.max(0, currentTop))}px`;
            }
        });
    }

    updateVolumeUI();
    }

    function increaseVolume() {
        currentVolume = Math.min(1, Number((currentVolume + 0.1).toFixed(2)));
    
    // ----- ARRASTAR PLAYER PELA TELA -----
    const playerStage = audioWidget ? audioWidget.querySelector('.gg-player-stage') : null;
    if (audioWidget && playerStage) {
        let isDragging = false;
        let startPointerX = 0;
        let startPointerY = 0;
        let startLeft = 0;
        let startTop = 0;

        playerStage.addEventListener('pointerdown', (e) => {
            // Não inicia arrasto ao clicar nos botões, no slider de volume ou na playlist
            if (e.target.closest('button, input, .gg-playlist-modal')) return;
            if (e.button !== undefined && e.button !== 0) return;

            const rect = audioWidget.getBoundingClientRect();
            isDragging = true;
            startPointerX = e.clientX;
            startPointerY = e.clientY;
            startLeft = rect.left;
            startTop = rect.top;

            audioWidget.style.left = `${startLeft}px`;
            audioWidget.style.top = `${startTop}px`;
            audioWidget.style.right = 'auto';
            audioWidget.style.bottom = 'auto';
            audioWidget.classList.add('gg-dragging');

            playerStage.setPointerCapture(e.pointerId);
        });

        playerStage.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startPointerX;
            const dy = e.clientY - startPointerY;

            const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
            const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
            const nextLeft = Math.min(maxLeft, Math.max(0, startLeft + dx));
            const nextTop = Math.min(maxTop, Math.max(0, startTop + dy));

            audioWidget.style.left = `${nextLeft}px`;
            audioWidget.style.top = `${nextTop}px`;
        });

        function stopDragging(e) {
            if (!isDragging) return;
            isDragging = false;
            audioWidget.classList.remove('gg-dragging');
            if (e && playerStage.hasPointerCapture(e.pointerId)) {
                playerStage.releasePointerCapture(e.pointerId);
            }
        }

        playerStage.addEventListener('pointerup', stopDragging);
        playerStage.addEventListener('pointercancel', stopDragging);

        // Mantém o player dentro da tela se a janela for redimensionada
        window.addEventListener('resize', () => {
            if (audioWidget.style.left) {
                const currentLeft = parseFloat(audioWidget.style.left) || 0;
                const currentTop = parseFloat(audioWidget.style.top) || 0;
                const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
                const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
                audioWidget.style.left = `${Math.min(maxLeft, Math.max(0, currentLeft))}px`;
                audioWidget.style.top = `${Math.min(maxTop, Math.max(0, currentTop))}px`;
            }
        });
    }

    updateVolumeUI();
    }

    // ----- INTRO -----
    function playIntroNow() {
        if (!introAudio || introEnded) return;
        introAudio.muted = false;
        introAudio.volume = 0.85;
        if (introAudio.paused) {
            introAudio.play().catch(() => {});
        }
    }

    function syncProgressWithIntro() {
        if (!introAudio || !userClickedEnter || introEnded || finishSequenceStarted) return;
        if (!isNaN(introAudio.duration) && introAudio.duration > 0) {
            const ratio = Math.min(0.95, Math.max(0.15, introAudio.currentTime / introAudio.duration));
            if (progressFill) progressFill.style.width = `${Math.round(ratio * 100)}%`;

            if (ratio < 0.45) {
                if (loadingText) loadingText.textContent = 'verifying your UES credentials...';
            } else {
                if (loadingText) loadingText.textContent = 'downloading the latest 411...';
            }
        }
    }

    function completeLoadingAndEnterSite() {
        if (finishSequenceStarted) return;
        finishSequenceStarted = true;

        if (progressFill) progressFill.style.width = '100%';
        if (loadingText) loadingText.textContent = 'spotted! welcome to the inner circle.';

        setTimeout(() => {
            if (overlay) overlay.classList.add('fade-out');
            document.body.classList.remove('gg-locked');
            document.body.classList.add('gg-revealed');

            if (audioWidget) audioWidget.classList.remove('gg-audio-hidden');

            if (themeAudio) {
                themeAudio.currentTime = 0;
                themeAudio.volume = currentVolume;
                themeAudio.play().then(() => {
                    updatePlayPauseUI();
                }).catch(() => {});
            }

            setTimeout(() => {
                if (overlay) overlay.remove();
            }, 850);
        }, 450);
    }

    // ----- EVENTOS DO PLAYER -----
    // Slider de volume arrastável na tela do player
    if (volumeSlider) {
        volumeSlider.addEventListener('input', (e) => {
            currentVolume = Number(e.target.value) / 100;
        
    // ----- ARRASTAR PLAYER PELA TELA -----
    const playerStage = audioWidget ? audioWidget.querySelector('.gg-player-stage') : null;
    if (audioWidget && playerStage) {
        let isDragging = false;
        let startPointerX = 0;
        let startPointerY = 0;
        let startLeft = 0;
        let startTop = 0;

        playerStage.addEventListener('pointerdown', (e) => {
            // Não inicia arrasto ao clicar nos botões, no slider de volume ou na playlist
            if (e.target.closest('button, input, .gg-playlist-modal')) return;
            if (e.button !== undefined && e.button !== 0) return;

            const rect = audioWidget.getBoundingClientRect();
            isDragging = true;
            startPointerX = e.clientX;
            startPointerY = e.clientY;
            startLeft = rect.left;
            startTop = rect.top;

            audioWidget.style.left = `${startLeft}px`;
            audioWidget.style.top = `${startTop}px`;
            audioWidget.style.right = 'auto';
            audioWidget.style.bottom = 'auto';
            audioWidget.classList.add('gg-dragging');

            playerStage.setPointerCapture(e.pointerId);
        });

        playerStage.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startPointerX;
            const dy = e.clientY - startPointerY;

            const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
            const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
            const nextLeft = Math.min(maxLeft, Math.max(0, startLeft + dx));
            const nextTop = Math.min(maxTop, Math.max(0, startTop + dy));

            audioWidget.style.left = `${nextLeft}px`;
            audioWidget.style.top = `${nextTop}px`;
        });

        function stopDragging(e) {
            if (!isDragging) return;
            isDragging = false;
            audioWidget.classList.remove('gg-dragging');
            if (e && playerStage.hasPointerCapture(e.pointerId)) {
                playerStage.releasePointerCapture(e.pointerId);
            }
        }

        playerStage.addEventListener('pointerup', stopDragging);
        playerStage.addEventListener('pointercancel', stopDragging);

        // Mantém o player dentro da tela se a janela for redimensionada
        window.addEventListener('resize', () => {
            if (audioWidget.style.left) {
                const currentLeft = parseFloat(audioWidget.style.left) || 0;
                const currentTop = parseFloat(audioWidget.style.top) || 0;
                const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
                const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
                audioWidget.style.left = `${Math.min(maxLeft, Math.max(0, currentLeft))}px`;
                audioWidget.style.top = `${Math.min(maxTop, Math.max(0, currentTop))}px`;
            }
        });
    }

    updateVolumeUI();
        });
    }

    // Volume pelos botões - e +
    if (volDownBtn) volDownBtn.addEventListener('click', decreaseVolume);
    if (volUpBtn) volUpBtn.addEventListener('click', increaseVolume);

    // Play / pause: botão da barra, botão da roda e botão central
    if (playPauseBtn) playPauseBtn.addEventListener('click', togglePlayPause);
    if (wheelPlayBtn) wheelPlayBtn.addEventListener('click', togglePlayPause);
    if (wheelCenterBtn) wheelCenterBtn.addEventListener('click', togglePlayPause);

    // Próxima música: botão da barra e botão da roda
    if (barNextBtn) barNextBtn.addEventListener('click', nextTrack);
    if (wheelNextBtn) wheelNextBtn.addEventListener('click', nextTrack);

    // Música anterior: botão da barra e botão da roda
    if (barPrevBtn) barPrevBtn.addEventListener('click', prevTrack);
    if (wheelPrevBtn) wheelPrevBtn.addEventListener('click', prevTrack);

    // Botão MENU na click wheel abre/fecha o modal da playlist
    if (wheelMenuBtn) {
        wheelMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePlaylistModal();
        });
    }

    if (playlistCloseBtn) {
        playlistCloseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            togglePlaylistModal(false);
        });
    }

    // Fecha o modal ao clicar fora do widget
    document.addEventListener('click', (e) => {
        if (audioWidget && !audioWidget.contains(e.target)) {
            togglePlaylistModal(false);
        }
    });

    // Sincronização do CD, ícone e título com o áudio
    if (themeAudio) {
        themeAudio.addEventListener('play', updatePlayPauseUI);
        themeAudio.addEventListener('pause', updatePlayPauseUI);
        themeAudio.addEventListener('ended', () => {
            if (TRACKS.length > 1) nextTrack();
        });
    }


    // ----- ARRASTAR PLAYER PELA TELA -----
    const playerStage = audioWidget ? audioWidget.querySelector('.gg-player-stage') : null;
    if (audioWidget && playerStage) {
        let isDragging = false;
        let startPointerX = 0;
        let startPointerY = 0;
        let startLeft = 0;
        let startTop = 0;

        playerStage.addEventListener('pointerdown', (e) => {
            // Não inicia arrasto ao clicar nos botões, no slider de volume ou na playlist
            if (e.target.closest('button, input, .gg-playlist-modal')) return;
            if (e.button !== undefined && e.button !== 0) return;

            const rect = audioWidget.getBoundingClientRect();
            isDragging = true;
            startPointerX = e.clientX;
            startPointerY = e.clientY;
            startLeft = rect.left;
            startTop = rect.top;

            audioWidget.style.left = `${startLeft}px`;
            audioWidget.style.top = `${startTop}px`;
            audioWidget.style.right = 'auto';
            audioWidget.style.bottom = 'auto';
            audioWidget.classList.add('gg-dragging');

            playerStage.setPointerCapture(e.pointerId);
        });

        playerStage.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startPointerX;
            const dy = e.clientY - startPointerY;

            const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
            const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
            const nextLeft = Math.min(maxLeft, Math.max(0, startLeft + dx));
            const nextTop = Math.min(maxTop, Math.max(0, startTop + dy));

            audioWidget.style.left = `${nextLeft}px`;
            audioWidget.style.top = `${nextTop}px`;
        });

        function stopDragging(e) {
            if (!isDragging) return;
            isDragging = false;
            audioWidget.classList.remove('gg-dragging');
            if (e && playerStage.hasPointerCapture(e.pointerId)) {
                playerStage.releasePointerCapture(e.pointerId);
            }
        }

        playerStage.addEventListener('pointerup', stopDragging);
        playerStage.addEventListener('pointercancel', stopDragging);

        // Mantém o player dentro da tela se a janela for redimensionada
        window.addEventListener('resize', () => {
            if (audioWidget.style.left) {
                const currentLeft = parseFloat(audioWidget.style.left) || 0;
                const currentTop = parseFloat(audioWidget.style.top) || 0;
                const maxLeft = Math.max(0, window.innerWidth - audioWidget.offsetWidth);
                const maxTop = Math.max(0, window.innerHeight - playerStage.offsetHeight);
                audioWidget.style.left = `${Math.min(maxLeft, Math.max(0, currentLeft))}px`;
                audioWidget.style.top = `${Math.min(maxTop, Math.max(0, currentTop))}px`;
            }
        });
    }

    updateVolumeUI();
    updateTitle(TRACKS[trackIndex].title);
    renderPlaylist();

    if (introAudio) {
        introAudio.addEventListener('timeupdate', syncProgressWithIntro);

        introAudio.addEventListener('ended', () => {
            introEnded = true;
            if (userClickedEnter) {
                completeLoadingAndEnterSite();
            }
        });
    }

    if (!overlay) return;

    document.body.classList.add('gg-locked');

    // Qualquer clique no modal já inicia a intro com som
    overlay.addEventListener('click', () => {
        if (!introEnded) {
            playIntroNow();
        }
    });

    if (enterBtn) {
        enterBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userClickedEnter = true;

            playIntroNow();

            if (actionArea) actionArea.classList.add('gg-hidden');
            if (loadingArea) loadingArea.classList.remove('gg-hidden');

            if (introEnded || !introAudio) {
                completeLoadingAndEnterSite();
            } else {
                if (progressFill) progressFill.style.width = '15%';
                if (loadingText) loadingText.textContent = 'verifying your UES credentials...';
            }
        });
    }
});