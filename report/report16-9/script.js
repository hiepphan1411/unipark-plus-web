(function () {
  const SLIDE_W = 1920;
  const SLIDE_H = 1080;

  const deck = document.getElementById("deck");
  const slides = Array.from(deck.querySelectorAll(".slide"));
  const btnPrev = document.getElementById("btnPrev");
  const btnNext = document.getElementById("btnNext");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const currentEl = document.getElementById("current");
  const totalEl = document.getElementById("total");
  const progressEl = document.getElementById("progress");

  let index = 0;

  // Đánh số trang tự động ở chân cột trái
  slides.forEach((slide, i) => {
    const pageNo = slide.querySelector(".page-no");
    if (pageNo) pageNo.textContent = `Trang ${i + 1} / ${slides.length}`;
  });
  totalEl.textContent = slides.length;

  // Scale slide 1920x1080 cho vừa màn hình, giữ tỉ lệ 16:9
  function fitDeck() {
    const isFs = !!document.fullscreenElement;
    const padding = isFs ? 0 : 40;
    const bottomSpace = isFs ? 0 : 70; // chừa chỗ cho thanh điều khiển
    const availW = window.innerWidth - padding * 2;
    const availH = window.innerHeight - padding - bottomSpace;
    const scale = Math.min(availW / SLIDE_W, availH / SLIDE_H);
    deck.style.transform = `scale(${scale})`;
  }

  function goTo(i) {
    index = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, n) => s.classList.toggle("active", n === index));

    currentEl.textContent = index + 1;
    btnPrev.disabled = index === 0;
    btnNext.disabled = index === slides.length - 1;
    progressEl.style.width = `${((index + 1) / slides.length) * 100}%`;

    // Lưu vị trí trên URL (#3) để F5 không bị về trang đầu
    history.replaceState(null, "", `#${index + 1}`);

    // Render charts khi chuyển đến slide tương ứng
    renderChartsIfNeeded(index);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  btnPrev.addEventListener("click", () => goTo(index - 1));
  btnNext.addEventListener("click", () => goTo(index + 1));
  btnFullscreen.addEventListener("click", toggleFullscreen);

  document.addEventListener("keydown", (e) => {
    switch (e.key) {
      case "ArrowRight":
      case "PageDown":
      case " ":
        e.preventDefault();
        goTo(index + 1);
        break;
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault();
        goTo(index - 1);
        break;
      case "Home":
        goTo(0);
        break;
      case "End":
        goTo(slides.length - 1);
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
    }
  });

  document.addEventListener("fullscreenchange", () => {
    const isFs = !!document.fullscreenElement;
    document.body.classList.toggle("is-fullscreen", isFs);
    btnFullscreen.innerHTML = isFs
      ? '<i class="bi bi-fullscreen-exit"></i>'
      : '<i class="bi bi-arrows-fullscreen"></i>';
    fitDeck();
  });

  // Hiện thanh điều khiển khi rê chuột lúc toàn màn hình
  let hideTimer;
  document.addEventListener("mousemove", () => {
    if (!document.fullscreenElement) return;
    document.body.classList.add("show-controls");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => document.body.classList.remove("show-controls"), 1500);
  });

  // Vuốt trên điện thoại / tablet
  let touchX = null;
  document.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  document.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) goTo(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  window.addEventListener("resize", fitDeck);

  // ================================================================
  // ApexCharts — Gantt Charts
  // ================================================================
  let ganttOverallRendered = false;
  let ganttWeekRendered = false;

  function renderChartsIfNeeded(slideIndex) {
    // Slide index 1 => Gantt tổng thể (Trang 2)
    if (slideIndex === 1 && !ganttOverallRendered) {
      ganttOverallRendered = true;
      setTimeout(() => renderGanttOverall(), 100);
    }
    // Slide index 2 => Gantt tuần (Trang 3)
    if (slideIndex === 2 && !ganttWeekRendered) {
      ganttWeekRendered = true;
      setTimeout(() => renderGanttWeek(), 100);
    }
  }

  // ---- Gantt tổng thể: 4 giai đoạn ----
  function renderGanttOverall() {
    const el = document.querySelector('#ganttOverall');
    if (!el) return;

    var options = {
      series: [
        {
          name: 'GĐ 1: Chuẩn bị & Nền tảng',
          data: [
            {
              x: 'SRS & Thiết kế kiến trúc',
              y: [new Date('2026-07-21').getTime(), new Date('2026-08-03').getTime()],
            },
            {
              x: 'Auth Module',
              y: [new Date('2026-08-04').getTime(), new Date('2026-08-17').getTime()],
            },
            {
              x: 'Thu thập dữ liệu AI',
              y: [new Date('2026-07-28').getTime(), new Date('2026-08-17').getTime()],
            },
            {
              x: 'AI Service (FastAPI)',
              y: [new Date('2026-08-04').getTime(), new Date('2026-08-24').getTime()],
            },
          ],
        },
        {
          name: 'GĐ 2: Triển khai Modules',
          data: [
            {
              x: 'VehicleCheckin Module',
              y: [new Date('2026-08-18').getTime(), new Date('2026-08-31').getTime()],
            },
            {
              x: 'Payment Module',
              y: [new Date('2026-09-01').getTime(), new Date('2026-09-14').getTime()],
            },
            {
              x: 'Notification Module',
              y: [new Date('2026-09-08').getTime(), new Date('2026-09-21').getTime()],
            },
            {
              x: 'AI Vision — YOLOv8-OBB',
              y: [new Date('2026-09-15').getTime(), new Date('2026-09-28').getTime()],
              goals: [
                {
                  name: 'Hiện tại',
                  value: new Date('2026-09-16').getTime(),
                  strokeColor: '#CD2F2A',
                },
              ],
            },
            {
              x: 'AI Vision — Tích hợp',
              y: [new Date('2026-09-29').getTime(), new Date('2026-10-12').getTime()],
            },
            {
              x: 'Reputation Module',
              y: [new Date('2026-10-06').getTime(), new Date('2026-10-19').getTime()],
            },
            {
              x: 'Guest Module',
              y: [new Date('2026-10-13').getTime(), new Date('2026-10-26').getTime()],
            },
          ],
        },
        {
          name: 'GĐ 3: Kiểm thử & Optimize',
          data: [
            {
              x: 'Test tích hợp toàn hệ thống',
              y: [new Date('2026-10-27').getTime(), new Date('2026-11-09').getTime()],
            },
            {
              x: 'Đánh giá AI precision/recall',
              y: [new Date('2026-10-27').getTime(), new Date('2026-11-05').getTime()],
            },
            {
              x: 'Sửa lỗi & tối ưu hiệu năng',
              y: [new Date('2026-11-01').getTime(), new Date('2026-11-09').getTime()],
            },
          ],
        },
        {
          name: 'GĐ 4: Báo cáo & Bảo vệ',
          data: [
            {
              x: 'Viết báo cáo khóa luận',
              y: [new Date('2026-11-10').getTime(), new Date('2026-11-20').getTime()],
            },
            {
              x: 'Slide & Video demo',
              y: [new Date('2026-11-15').getTime(), new Date('2026-11-23').getTime()],
            },
            {
              x: 'Rà soát & Nộp bài',
              y: [new Date('2026-11-20').getTime(), new Date('2026-11-23').getTime()],
            },
          ],
        },
      ],
      chart: {
        height: 520,
        type: 'rangeBar',
        fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
        toolbar: { show: false },
        animations: {
          enabled: true,
          easing: 'easeinout',
          speed: 600,
        },
      },
      plotOptions: {
        bar: {
          horizontal: true,
          barHeight: '75%',
          borderRadius: 4,
          rangeBarGroupRows: true,
        },
      },
      colors: ['#2f80c9', '#ff9800', '#4caf50', '#ab47bc'],
      xaxis: {
        type: 'datetime',
        labels: {
          format: 'dd/MM',
          style: { fontSize: '13px' },
        },
      },
      yaxis: {
        labels: {
          style: { fontSize: '13px' },
        },
      },
      stroke: {
        width: 1,
      },
      fill: {
        type: 'solid',
        opacity: 0.7,
      },
      legend: {
        position: 'top',
        horizontalAlign: 'left',
        fontSize: '14px',
        fontWeight: 600,
        markers: { radius: 4 },
      },
      tooltip: {
        custom: function({ series, seriesIndex, dataPointIndex, w }) {
          const data = w.config.series[seriesIndex].data[dataPointIndex];
          const start = new Date(data.y[0]);
          const end = new Date(data.y[1]);
          const fmt = (d) => `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}`;
          return `<div style="padding:10px 14px; font-size:14px;">
            <strong>${data.x}</strong><br/>
            <span style="color:#6b7785;">${fmt(start)} → ${fmt(end)}</span>
          </div>`;
        },
      },
      annotations: {
        xaxis: [
          {
            x: new Date('2026-09-16').getTime(),
            strokeDashArray: 4,
            borderColor: '#CD2F2A',
            label: {
              text: 'Hôm nay (16/09)',
              borderColor: '#CD2F2A',
              style: {
                color: '#fff',
                background: '#CD2F2A',
                fontSize: '12px',
                fontWeight: 600,
              },
            },
          },
        ],
      },
    };

    var chart = new ApexCharts(el, options);
    chart.render();
  }

  // ---- Gantt tuần này: chi tiết Sprint 4 ----
  function renderGanttWeek() {
    const el = document.querySelector('#ganttWeek');
    if (!el) return;

    var options = {
      series: [
        {
          name: 'AI Vision',
          data: [
            {
              x: 'Thu thập ảnh camera bãi xe',
              y: [new Date('2026-09-15').getTime(), new Date('2026-09-18').getTime()],
            },
            {
              x: 'Gán nhãn dataset (LabelImg)',
              y: [new Date('2026-09-17').getTime(), new Date('2026-09-21').getTime()],
            },
            {
              x: 'Huấn luyện YOLOv8-OBB',
              y: [new Date('2026-09-20').getTime(), new Date('2026-09-25').getTime()],
            },
            {
              x: 'Đánh giá mAP & tinh chỉnh',
              y: [new Date('2026-09-24').getTime(), new Date('2026-09-28').getTime()],
            },
          ],
        },
        {
          name: 'Payment Module',
          data: [
            {
              x: 'API mua gói tháng',
              y: [new Date('2026-09-15').getTime(), new Date('2026-09-19').getTime()],
            },
            {
              x: 'Tích hợp QR Pay / Momo',
              y: [new Date('2026-09-18').getTime(), new Date('2026-09-23').getTime()],
            },
            {
              x: 'Quản lý gói dịch vụ (Admin)',
              y: [new Date('2026-09-22').getTime(), new Date('2026-09-26').getTime()],
            },
          ],
        },
        {
          name: 'Guest Module',
          data: [
            {
              x: 'Luồng khách vãng lai (ALPR + OTP)',
              y: [new Date('2026-09-17').getTime(), new Date('2026-09-24').getTime()],
            },
            {
              x: 'UI Mobile màn guest check-in',
              y: [new Date('2026-09-23').getTime(), new Date('2026-09-28').getTime()],
            },
          ],
        },
        {
          name: 'Notification Module',
          data: [
            {
              x: 'Push notification service',
              y: [new Date('2026-09-16').getTime(), new Date('2026-09-21').getTime()],
            },
            {
              x: 'FCM Integration (Mobile)',
              y: [new Date('2026-09-20').getTime(), new Date('2026-09-25').getTime()],
            },
          ],
        },
      ],
      chart: {
        height: 520,
        type: 'rangeBar',
        fontFamily: '"Be Vietnam Pro", system-ui, sans-serif',
        toolbar: { show: false },
        animations: {
          enabled: true,
          easing: 'easeinout',
          speed: 600,
        },
      },
      plotOptions: {
        bar: {
          horizontal: true,
          barHeight: '78%',
          borderRadius: 4,
          rangeBarGroupRows: true,
        },
      },
      colors: ['#ff9800', '#2f80c9', '#4caf50', '#ab47bc'],
      xaxis: {
        type: 'datetime',
        min: new Date('2026-09-15').getTime(),
        max: new Date('2026-09-29').getTime(),
        labels: {
          format: 'dd/MM (ddd)',
          style: { fontSize: '13px' },
        },
      },
      yaxis: {
        labels: {
          style: { fontSize: '13px' },
        },
      },
      stroke: {
        width: 1,
      },
      fill: {
        type: 'solid',
        opacity: 0.7,
      },
      legend: {
        position: 'top',
        horizontalAlign: 'left',
        fontSize: '14px',
        fontWeight: 600,
        markers: { radius: 4 },
      },
      tooltip: {
        custom: function({ series, seriesIndex, dataPointIndex, w }) {
          const data = w.config.series[seriesIndex].data[dataPointIndex];
          const start = new Date(data.y[0]);
          const end = new Date(data.y[1]);
          const fmt = (d) => `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}`;
          const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
          return `<div style="padding:10px 14px; font-size:14px;">
            <strong>${data.x}</strong><br/>
            <span style="color:#6b7785;">${fmt(start)} → ${fmt(end)} (${days} ngày)</span>
          </div>`;
        },
      },
      annotations: {
        xaxis: [
          {
            x: new Date('2026-09-16').getTime(),
            strokeDashArray: 4,
            borderColor: '#CD2F2A',
            label: {
              text: 'Hôm nay (16/09)',
              borderColor: '#CD2F2A',
              style: {
                color: '#fff',
                background: '#CD2F2A',
                fontSize: '12px',
                fontWeight: 600,
              },
            },
          },
        ],
      },
    };

    var chart = new ApexCharts(el, options);
    chart.render();
  }

  // ================================================================
  // Khởi tạo
  // ================================================================
  const start = parseInt(location.hash.replace("#", ""), 10);
  fitDeck();
  goTo(Number.isNaN(start) ? 0 : start - 1);
})();
