import { getAboutUser } from "@/config/redux/action/authAction";
import DashboardLayout from "@/layouts/DashboardLayout";
import UserLayout from "@/layouts/UserLayout";
import Image from "next/image";
import React, { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import styles from "./index.module.css";
import { BASE_URL, clientServer } from "@/config";
import { getAllPosts } from "@/config/redux/action/postAction";

export default function ProfilePage() {
  const authState = useSelector((state) => state.auth);
  const postReducer = useSelector((state) => state.post || {});

  const [userProfile, setUserProfile] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inputData, setInputData] = useState({ company: "", position: "", years: "" });
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState({ show: false, message: "", isError: false });

  const dispatch = useDispatch();

  const handleWorkInputChange = (e) => {
    const { name, value } = e.target;
    setInputData({ ...inputData, [name]: value });
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      dispatch(getAboutUser({ token }));
      dispatch(getAllPosts());
    }
  }, [dispatch]);

  useEffect(() => {
    if (authState.user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUserProfile(authState.user);
    }
  }, [authState.user]);

  const userPosts = useMemo(() => {
    if (!postReducer?.posts || !authState.user?.userId?.username) return [];
    return postReducer.posts.filter((post) => {
      return post.userId?.username === authState.user.userId.username;
    });
  }, [postReducer.posts, authState.user]);

  const updateProfilePicture = async (file) => {
    if (!file) return;
    const formData = new FormData();
    formData.append("profile_picture", file);
    formData.append("token", localStorage.getItem("token") || "");

    try {
      await clientServer.post("/update_profile_picture", formData);
      const token = localStorage.getItem("token");
      dispatch(getAboutUser({ token }));
      setSaveStatus({ show: true, message: "Profile picture updated!", isError: false });
      setTimeout(() => setSaveStatus({ show: false, message: "", isError: false }), 3000);
    } catch (err) {
      setSaveStatus({ show: true, message: err.response?.data?.message || "Failed to update profile picture", isError: true });
      setTimeout(() => setSaveStatus({ show: false, message: "", isError: false }), 3000);
    }
  };

  const updateProfileData = async () => {
    setIsSaving(true);
    try {
      const token = localStorage.getItem("token");
      await clientServer.post("/user_update", {
        token,
        name: userProfile.userId?.name,
      });

      await clientServer.post("/update_profile_data", {
        token,
        bio: userProfile.bio || "",
        currentPost: userProfile.currentPost || "",
        pastWork: userProfile.pastWork || [],
        education: userProfile.education || [],
      });

      await dispatch(getAboutUser({ token }));
      setSaveStatus({ show: true, message: "Profile updated successfully!", isError: false });
      setTimeout(() => setSaveStatus({ show: false, message: "", isError: false }), 3000);
    } catch (err) {
      setSaveStatus({ show: true, message: err.response?.data?.message || "Failed to update profile", isError: true });
      setTimeout(() => setSaveStatus({ show: false, message: "", isError: false }), 3000);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddWork = () => {
    if (!inputData.company || !inputData.position) return;
    const updatedPastWork = [...(userProfile.pastWork || []), inputData];
    setUserProfile({
      ...userProfile,
      pastWork: updatedPastWork,
    });
    setInputData({ company: "", position: "", years: "" });
    setIsModalOpen(false);
  };

  const handleDeleteWork = (indexToRemove) => {
    const updatedPastWork = (userProfile.pastWork || []).filter((_, i) => i !== indexToRemove);
    setUserProfile({
      ...userProfile,
      pastWork: updatedPastWork,
    });
  };

  return (
    <UserLayout>
      <DashboardLayout>
        {authState.user && userProfile.userId ? (
          <div className={styles.container}>
            <div className={styles.backDropContainer}>
              <label
                htmlFor="profilePictureUpload"
                className={styles.backDrop__overlay}
                title="Change profile picture"
              >
                <p>Change Photo</p>
              </label>
              <input
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    updateProfilePicture(e.target.files[0]);
                  }
                }}
                hidden
                type="file"
                accept="image/*"
                id="profilePictureUpload"
              />
              <Image
                src={
                  userProfile.userId?.profilePicture
                    ? `${BASE_URL}/${userProfile.userId.profilePicture}`
                    : `${BASE_URL}/default.jpg`
                }
                alt="Profile picture"
                width={160}
                height={160}
                className={styles.profileAvatar}
              />
            </div>

            <div className={styles.profileContainer__details}>
              {saveStatus.show && (
                <div
                  className={styles.statusToast}
                  style={{
                    backgroundColor: saveStatus.isError ? "#ffebee" : "#e8f5e9",
                    color: saveStatus.isError ? "#c62828" : "#2e7d32",
                    borderColor: saveStatus.isError ? "#ef9a9a" : "#a5d6a7",
                  }}
                >
                  {saveStatus.message}
                </div>
              )}

              <div className={styles.detailsRow}>
                <div className={styles.leftProfileSection}>
                  <div className={styles.nameUsernameRow}>
                    <div style={{ flex: 1 }}>
                      <label className={styles.fieldLabel}>Display Name</label>
                      <input
                        className={styles.nameEdit}
                        type="text"
                        placeholder="Enter full name"
                        value={userProfile.userId?.name || ""}
                        onChange={(e) => {
                          setUserProfile({
                            ...userProfile,
                            userId: {
                              ...userProfile.userId,
                              name: e.target.value,
                            },
                          });
                        }}
                      />
                    </div>
                    <div style={{ paddingBottom: "8px" }}>
                      <p className={styles.usernameTag}>
                        @{userProfile.userId?.username}
                      </p>
                    </div>
                  </div>

                  <div style={{ marginTop: "1rem" }}>
                    <label className={styles.fieldLabel}>Headline / Current Position</label>
                    <input
                      className={styles.currentPostInput}
                      type="text"
                      placeholder="e.g. Software Engineer at Tech Corp"
                      value={userProfile.currentPost || ""}
                      onChange={(e) => {
                        setUserProfile({
                          ...userProfile,
                          currentPost: e.target.value,
                        });
                      }}
                    />
                  </div>

                  <div style={{ marginTop: "1.2rem" }}>
                    <label className={styles.fieldLabel}>About / Bio</label>
                    <textarea
                      className={styles.bioTextarea}
                      value={userProfile.bio || ""}
                      placeholder="Tell the community about yourself, your skills, and experience..."
                      onChange={(e) => {
                        setUserProfile({ ...userProfile, bio: e.target.value });
                      }}
                      rows={4}
                    />
                  </div>
                </div>

                <div className={styles.rightActivitySection}>
                  <h3>Recent Activity</h3>
                  {userPosts.length === 0 ? (
                    <p style={{ color: "#777", fontSize: "0.9rem", marginTop: "0.5rem" }}>
                      No posts shared yet
                    </p>
                  ) : (
                    <div className={styles.activityList}>
                      {userPosts.map((post) => {
                        return (
                          <div key={post._id} className={styles.postCard}>
                            <div className={styles.card}>
                              {post.media ? (
                                <div className={styles.card__profileContainer}>
                                  <Image
                                    src={`${BASE_URL}/${post.media}`}
                                    alt="Activity post"
                                    width={60}
                                    height={60}
                                    style={{ borderRadius: "6px", objectFit: "cover" }}
                                  />
                                </div>
                              ) : null}
                              <p className={styles.postCardBody}>{post.body}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={styles.workHistorySection}>
              <h4>Work History</h4>
              <div className={styles.workHistoryContainer}>
                {(userProfile.pastWork || []).map((work, index) => {
                  return (
                    <div key={index} className={styles.workHistoryCard}>
                      <div className={styles.workCardHeader}>
                        <p style={{ fontWeight: "bold" }}>
                          {work.company} - {work.position}
                        </p>
                        <button
                          onClick={() => handleDeleteWork(index)}
                          className={styles.deleteWorkBtn}
                          title="Remove"
                        >
                          ×
                        </button>
                      </div>
                      <p style={{ color: "#666", fontSize: "0.88rem" }}>{work.years}</p>
                    </div>
                  );
                })}

                <button
                  className={styles.addWorkButton}
                  onClick={() => {
                    setInputData({ company: "", position: "", years: "" });
                    setIsModalOpen(true);
                  }}
                >
                  + Add Experience
                </button>
              </div>
            </div>

            <div style={{ marginTop: "1rem", display: "flex", gap: "1rem", alignItems: "center" }}>
              <button
                onClick={updateProfileData}
                disabled={isSaving}
                className={styles.saveProfileBtn}
              >
                {isSaving ? "Saving Changes..." : "Save Profile"}
              </button>
            </div>
          </div>
        ) : (
          <div style={{ padding: "2rem", textAlign: "center" }}>
            <h2>Loading profile...</h2>
          </div>
        )}

        {isModalOpen && (
          <div
            onClick={() => {
              setIsModalOpen(false);
            }}
            className={styles.commentsContainer}
          >
            <div
              onClick={(e) => {
                e.stopPropagation();
              }}
              className={styles.allCommentsContainer}
            >
              <h3 style={{ marginBottom: "0.5rem" }}>Add Experience</h3>
              <input
                onChange={handleWorkInputChange}
                value={inputData.company}
                name="company"
                className={styles.inputField}
                type="text"
                placeholder="Company / Organization Name"
              />
              <input
                onChange={handleWorkInputChange}
                value={inputData.position}
                name="position"
                className={styles.inputField}
                type="text"
                placeholder="Job Role / Position"
              />
              <input
                onChange={handleWorkInputChange}
                value={inputData.years}
                name="years"
                className={styles.inputField}
                type="text"
                placeholder="Duration (e.g. 2022 - 2024)"
              />
              <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
                <button
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: "0.6rem 1.2rem",
                    borderRadius: "8px",
                    border: "1px solid #ccc",
                    background: "#f5f5f5",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddWork}
                  className={styles.saveProfileBtn}
                >
                  Save Experience
                </button>
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </UserLayout>
  );
}
