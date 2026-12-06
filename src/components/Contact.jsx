import { useEffect, useRef, useState } from "react";
import contactImage from "../assets/images/contact.jpeg";
import githubIcon from "../assets/images/icon/github.png";
import instagramIcon from "../assets/images/icon/instagram.png";
import linkedInIcon from "../assets/images/icon/linkedn.png";
import tikTokIcon from "../assets/images/icon/tiktok.webp";
import { supabase } from "../lib/supabase";

const SOCIAL_ICONS = {
  LinkedIn: linkedInIcon,
  Instagram: instagramIcon,
  GitHub: githubIcon,
  TikTok: tikTokIcon,
};

const SOCIAL_DETAILS = {
  LinkedIn: "Let's connect",
  Instagram: "Profil Instagram",
  GitHub: "Profil GitHub",
  TikTok: "Profil TikTok",
};

const MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024;
const PROFILE_PHOTO_EXTENSIONS = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const WHATSAPP_NUMBER = "6285846673601";

function formatCommentDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function mapComment(row) {
  let photo = "";
  if (row.photo_path) {
    const { data } = supabase.storage.from("comment-photos").getPublicUrl(row.photo_path);
    photo = data.publicUrl;
  }
  return {
    id: row.id,
    name: row.name,
    text: row.text,
    photo,
    createdAt: row.created_at,
  };
}

export default function Contact({ links, onShowToast }) {
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [senderMessage, setSenderMessage] = useState("");

  const [commentName, setCommentName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentPhoto, setCommentPhoto] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentsError, setCommentsError] = useState("");
  const profilePhotoInput = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function loadComments() {
      if (!supabase) {
        const message =
          "Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.";
        setCommentsError(message);
        onShowToast(message);
        return;
      }

      try {
        const { data, error } = await supabase
          .from("comments")
          .select("id,name,text,photo_path,created_at")
          .order("created_at", { ascending: false })
          .limit(200);
        if (error) throw error;
        if (isMounted) {
          setComments(data.map(mapComment));
          setCommentsError("");
        }
      } catch (error) {
        if (isMounted) {
          setCommentsError("Komentar tidak dapat dimuat. Periksa tabel dan policy Supabase.");
          onShowToast(error.message || "Komentar gagal dimuat.");
        }
      }
    }

    loadComments();
    return () => {
      isMounted = false;
    };
  }, [onShowToast]);

  function handleMessageSubmit(event) {
    event.preventDefault();

    const whatsappText = [
      `*Nama: ${senderName.trim()}*`,
      `*Email: ${senderEmail.trim()}*`,
      "*Pesan Pengirim:*",
      senderMessage.trim(),
    ].join("\n");
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`;

    const whatsappWindow = window.open(whatsappUrl, "_blank");
    if (!whatsappWindow) {
      onShowToast("WhatsApp tidak dapat dibuka. Izinkan pop-up lalu coba lagi.");
      return;
    }

    whatsappWindow.opener = null;
    setSenderName("");
    setSenderEmail("");
    setSenderMessage("");
    onShowToast("WhatsApp dibuka. Tekan Kirim untuk mengirim pesan.");
  }

  function handleProfilePhotoChange(event) {
    const file = event.currentTarget.files?.[0] ?? null;
    if (!file) return;

    if (!PROFILE_PHOTO_EXTENSIONS[file.type]) {
      event.currentTarget.value = "";
      setCommentPhoto(null);
      onShowToast("Foto profil harus PNG, JPG, WEBP, atau GIF.");
      return;
    }

    if (file.size > MAX_PROFILE_PHOTO_SIZE) {
      event.currentTarget.value = "";
      setCommentPhoto(null);
      onShowToast("Ukuran foto profil maksimal 5MB.");
      return;
    }

    setCommentPhoto(file);
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();
    const trimmedName = commentName.trim();
    const trimmedText = commentText.trim();
    if (!trimmedName || !trimmedText) {
      onShowToast("Nama dan komentar wajib diisi.");
      return;
    }

    if (!supabase) {
      onShowToast("Supabase belum dikonfigurasi.");
      return;
    }

    let uploadedPhotoPath = "";
    let photoUploaded = false;
    try {
      if (commentPhoto) {
        const extension = PROFILE_PHOTO_EXTENSIONS[commentPhoto.type];
        uploadedPhotoPath = `${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("comment-photos")
          .upload(uploadedPhotoPath, commentPhoto, {
            cacheControl: "3600",
            contentType: commentPhoto.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;
        photoUploaded = true;
      }

      const { data, error } = await supabase
        .from("comments")
        .insert({
          name: trimmedName,
          text: trimmedText,
          photo_path: uploadedPhotoPath || null,
        })
        .select("id,name,text,photo_path,created_at")
        .single();
      if (error) throw error;
      if (!data) throw new Error("Supabase tidak mengembalikan komentar yang tersimpan.");

      setComments((previous) => [mapComment(data), ...previous]);
      setCommentsError("");
      setCommentName("");
      setCommentText("");
      setCommentPhoto(null);
      if (profilePhotoInput.current) profilePhotoInput.current.value = "";
      onShowToast("Komentar berhasil disimpan.");
    } catch (error) {
      const message = error.message || "Komentar gagal disimpan.";
      onShowToast(
        photoUploaded
          ? `Komentar gagal disimpan. Foto sudah terunggah ke Storage. ${message}`
          : message
      );
    }
  }

  return (
    <section id="contact" className="light-s pad">
      <h2 className="title">Hubungi Saya</h2>

      <div className="cg contact-grid">
        <div className="contact-sidebar">
          <form className="box contact-message-card" id="f1" onSubmit={handleMessageSubmit}>
            <div className="contact-intro">
              <h3>Hubungi</h3>
              <p>Ada yang mau didiskusikan? Langsung kirim pesan aja ya..!</p>
            </div>

            <label className="contact-field">
              <i className="fa-regular fa-user" aria-hidden="true" />
              <span className="sr-only">Nama Anda</span>
              <input
                required
                placeholder="Nama Anda"
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
              />
            </label>

            <label className="contact-field">
              <i className="fa-regular fa-envelope" aria-hidden="true" />
              <span className="sr-only">Email Anda</span>
              <input
                required
                type="email"
                placeholder="Email Anda"
                value={senderEmail}
                onChange={(event) => setSenderEmail(event.target.value)}
              />
            </label>

            <label className="contact-message-field">
              <i className="fa-regular fa-message" aria-hidden="true" />
              <span className="sr-only">Pesan Anda</span>
              <textarea
                required
                placeholder="Pesan Anda"
                value={senderMessage}
                onChange={(event) => setSenderMessage(event.target.value)}
              />
            </label>

            <button type="submit" className="btn contact-submit">
              <i className="fa-regular fa-paper-plane" aria-hidden="true" />
              Kirim Pesan
            </button>
          </form>

          <aside className="box findme-card">
            <h3>Find Me</h3>
            <div className="social-list">
              {links.map(([label, url]) => {
                const external = /^https?:\/\//i.test(url);
                return (
                  <a
                    className="social-link"
                    key={label}
                    href={url}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noopener noreferrer" : undefined}
                  >
                    {SOCIAL_ICONS[label] ? (
                      <img className="social-icon" src={SOCIAL_ICONS[label]} alt="" />
                    ) : (
                      <span className="social-icon social-icon-fallback" aria-hidden="true">
                        <i className="fa-solid fa-globe" />
                      </span>
                    )}
                    <span className="social-copy">
                      <b>{label}</b>
                      <small>{SOCIAL_DETAILS[label] || `Profil ${label}`}</small>
                    </span>
                    <i
                      className="fa-solid fa-arrow-up-right-from-square social-external"
                      aria-hidden="true"
                    />
                  </a>
                );
              })}
            </div>
            <img className="findme-photo" src={contactImage} alt="Foto profil" />
          </aside>
        </div>

        <div className="contact-main">
          <form className="box comment-form-card" id="f2" onSubmit={handleCommentSubmit}>
            <div className="contact-card-heading">
              <span className="contact-heading-icon" aria-hidden="true">
                <i className="fa-regular fa-comment-dots" />
              </span>
              <h3>Tulis Komentar</h3>
            </div>

            <label className="form-label" htmlFor="cn">
              Nama
            </label>
            <input
              required
              id="cn"
              maxLength={80}
              placeholder="Masukkan nama kamu"
              value={commentName}
              onChange={(event) => setCommentName(event.target.value)}
            />

            <label className="form-label" htmlFor="ct">
              Komentar
            </label>
            <textarea
              required
              id="ct"
              maxLength={2000}
              placeholder="Tulis komentar kamu di sini..."
              value={commentText}
              onChange={(event) => setCommentText(event.target.value)}
            />

            <label className="form-label" htmlFor="comment-photo">
              Foto Profil (opsional)
            </label>
            <label className="photo-upload">
              <span>
                <i className="fa-regular fa-image" aria-hidden="true" />
                {commentPhoto?.name || "Choose Profile Photo"}
              </span>
              <input
                ref={profilePhotoInput}
                id="comment-photo"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                aria-label="Pilih foto profil (opsional)"
                onChange={handleProfilePhotoChange}
              />
            </label>
            <small className="upload-hint">Max file size: 5MB</small>

            <button type="submit" className="btn contact-submit">
              <i className="fa-regular fa-paper-plane" aria-hidden="true" />
              Kirim Komentar
            </button>
          </form>

          <section className="box comments-card" aria-labelledby="comments-title">
            <div className="contact-card-heading">
              <span className="contact-heading-icon" aria-hidden="true">
                <i className="fa-regular fa-comment-dots" />
              </span>
              <h3 id="comments-title">
                Komentar <span className="comment-count">({comments.length})</span>
              </h3>
            </div>
            <div className="comments-list">
              {comments.length ? (
                comments.map((comment) => (
                  <article className="comment-row" key={comment.id}>
                    <span className="comment-avatar">
                      {comment.photo ? (
                        <img src={comment.photo} alt="" />
                      ) : (
                        <i className="fa-regular fa-circle-user" aria-hidden="true" />
                      )}
                    </span>
                    <div className="comment-body">
                      <b>{comment.name}</b>
                      <p>{comment.text}</p>
                    </div>
                    <time dateTime={comment.createdAt}>
                      {formatCommentDate(comment.createdAt)}
                    </time>
                  </article>
                ))
              ) : (
                <p className="comment-empty">
                  {commentsError || "Belum ada komentar. Jadilah yang pertama."}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
