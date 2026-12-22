// 보통 웹 페이지에서 파일을 주는 법. 휴대폰은 공유 창(사진에 저장), PC는 내려받기.
const viaLink = a => { document.body.append(a); a.click(); a.remove(); };

export function makeDownloads({ touch = matchMedia('(pointer:coarse)').matches, nav = navigator, click = viaLink } = {}) {
  return {
    async save({ filename, data }) {
      const files = [new File([data], filename, { type: data.type })];
      if (touch && nav.canShare?.({ files })) {
        try { await nav.share({ files }); return; } catch (e) { if (e.name === 'AbortError') throw Object.assign(new Error('취소'), { code: 'declined' }); } // 그 밖의 까닭이면 내려받기로
      }
      const a = document.createElement('a'), url = URL.createObjectURL(data);
      a.href = url; a.download = filename; click(a);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
  };
}
