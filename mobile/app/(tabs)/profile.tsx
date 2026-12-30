import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import type { User } from "@supabase/supabase-js";
import { isMobileSupabaseConfigured, supabase } from "@/lib/supabase";
import { COLORS } from "@/lib/theme";

export default function ProfileScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user ?? null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
      if (session?.user) setModalVisible(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function handleSignIn() {
    if (!supabase || !email.trim() || !password) return;
    setLoading(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (error) {
      setMessage(error.message);
    } else {
      setModalVisible(false);
    }
  }

  async function handleSignUp() {
    if (!supabase || !email.trim() || password.length < 6) {
      setMessage("이메일과 6자 이상의 비밀번호를 입력해 주세요.");
      return;
    }
    const displayName = nickname.trim() || email.trim().split("@")[0];
    setLoading(true);
    setMessage("");
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: "brewatlas://auth/callback",
        data: { full_name: displayName, name: displayName },
      },
    });
    setLoading(false);
    if (error) {
      setMessage(error.message);
    } else if (data.session) {
      setModalVisible(false);
    } else {
      setMessage(
        "회원가입이 완료되었습니다. 메일함의 인증 링크를 확인해 주세요."
      );
    }
  }

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {user
            ? (user.user_metadata?.full_name as string | undefined) ||
              user.email?.split("@")[0]
            : "BrewAtlas 브루어"}
        </Text>
        <Text style={styles.sub}>
          {user
            ? `로그인됨 · ${user.email}`
            : "로그인하거나 회원가입하면 웹과 앱의 원두 도감·카페 리뷰·홈카페 레시피가 동기화됩니다."}
        </Text>

        {user ? (
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleSignOut}>
            <Text style={styles.secondaryBtnText}>로그아웃</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => {
              setMessage("");
              setModalVisible(true);
            }}
          >
            <Text style={styles.primaryBtnText}>로그인 / 회원가입</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Native Popup Login / Sign-Up Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setModalVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>BrewAtlas 시작하기</Text>

            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tabBtn, authTab === "signin" && styles.tabActive]}
                onPress={() => {
                  setAuthTab("signin");
                  setMessage("");
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    authTab === "signin" && styles.tabTextActive,
                  ]}
                >
                  로그인
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, authTab === "signup" && styles.tabActive]}
                onPress={() => {
                  setAuthTab("signup");
                  setMessage("");
                }}
              >
                <Text
                  style={[
                    styles.tabText,
                    authTab === "signup" && styles.tabTextActive,
                  ]}
                >
                  회원가입
                </Text>
              </TouchableOpacity>
            </View>

            {!isMobileSupabaseConfigured ? (
              <Text style={styles.modalSub}>
                mobile/.env 파일에 Supabase URL과 Anon Key를 먼저 설정해 주세요.
              </Text>
            ) : (
              <>
                {authTab === "signup" && (
                  <TextInput
                    style={styles.input}
                    value={nickname}
                    onChangeText={setNickname}
                    placeholder="닉네임 (예: 성수동바리스타)"
                  />
                )}
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="이메일 (brewer@example.com)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="비밀번호 (6자 이상)"
                  secureTextEntry
                />
                <TouchableOpacity
                  style={styles.primaryBtn}
                  disabled={loading}
                  onPress={authTab === "signup" ? handleSignUp : handleSignIn}
                >
                  <Text style={styles.primaryBtnText}>
                    {loading
                      ? "처리 중..."
                      : authTab === "signup"
                        ? "회원가입 완료"
                        : "이메일로 로그인"}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {message ? <Text style={styles.notice}>{message}</Text> : null}

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeBtnText}>닫기</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.espresso },
  sub: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  tabRow: {
    flexDirection: "row",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
  },
  tabActive: { backgroundColor: COLORS.espresso },
  tabText: { fontSize: 13, fontWeight: "700", color: COLORS.muted },
  tabTextActive: { color: "#fffbeb" },
  primaryBtn: {
    backgroundColor: COLORS.espresso,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#fffbeb", fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 6,
  },
  secondaryBtnText: { color: COLORS.espresso, fontSize: 14, fontWeight: "700" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 22,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: COLORS.espresso },
  modalSub: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  notice: { fontSize: 12, color: COLORS.origin, lineHeight: 18 },
  closeBtn: { alignItems: "center", paddingVertical: 6 },
  closeBtnText: { fontSize: 13, color: COLORS.muted, fontWeight: "600" },
});
