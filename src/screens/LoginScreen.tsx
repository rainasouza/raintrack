import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { authErrorMessage } from '../auth/authErrors';
import { BrandMark } from '../components/BrandMark';
import { PressableScale } from '../components/motion/PressableScale';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { colors } from '../theme';

type Mode = 'signIn' | 'signUp';

export function LoginScreen() {
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isSignUp = mode === 'signUp';
  const side = useBreakpoint() !== 'compact';

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (isSignUp && password !== confirm) {
      setError('As senhas não conferem.');
      return;
    }
    setBusy(true);
    try {
      await (isSignUp ? signUp(email, password) : signIn(email, password));
      // Sucesso: o AuthProvider recebe o usuário e o App troca de tela sozinho.
    } catch (e) {
      setError(authErrorMessage(e));
      setBusy(false);
    }
  };

  const forgot = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Digite seu e-mail para receber o link de redefinição.');
      return;
    }
    try {
      await resetPassword(email);
      setInfo('Se existir uma conta com este e-mail, enviamos um link de redefinição.');
    } catch (e) {
      setError(authErrorMessage(e));
    }
  };

  const switchMode = () => {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setError(null);
    setInfo(null);
  };

  // Mesmo desenho nos dois tamanhos: painel da marca + formulário. No celular o painel vira uma faixa no topo.
  const panel = (
    <View style={[styles.panel, !side && styles.panelTop]}>
      <BrandMark size={side ? 44 : 36} />
      <View style={styles.panelBody}>
        <Text style={[styles.tagline, !side && styles.taglineCompact]}>Quanto choveu, onde e quando, em um olhar.</Text>
        <Text style={[styles.panelText, !side && styles.panelTextCompact]}>
          Precipitação por hora, dia, mês ou ano para qualquer município, com dados desde 1940.
        </Text>
      </View>
      <View
        style={[styles.rain, !side && styles.rainCompact]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {RAIN.map((h, i) => (
          <View
            key={i}
            style={[styles.drop, !side && styles.dropCompact, { height: side ? h : Math.round(h * 0.4) }, i === RAIN.length - 2 && styles.dropPeak]}
          />
        ))}
      </View>
    </View>
  );

  const form = (
    <View style={[styles.box, side ? styles.boxSide : styles.boxCompact]}>
      <Text style={styles.formTitle}>{isSignUp ? 'Criar conta' : 'Entrar'}</Text>
      <Text style={[styles.subtitle, styles.subtitleSide]}>
        {isSignUp ? 'Crie sua conta para salvar cidades favoritas.' : 'Entre para ver suas cidades favoritas.'}
      </Text>

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="E-mail"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Senha"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          secureTextEntry
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          onSubmitEditing={isSignUp ? undefined : submit}
        />
        {isSignUp && (
          <TextInput
            value={confirm}
            onChangeText={setConfirm}
            placeholder="Confirmar senha"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            onSubmitEditing={submit}
          />
        )}

        {error && <Text style={styles.error}>{error}</Text>}
        {info && <Text style={styles.info}>{info}</Text>}

        <PressableScale
          haptic
          onPress={submit}
          disabled={busy}
          style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonPressed]}
        >
          {busy ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Text style={styles.buttonText}>{isSignUp ? 'Criar conta' : 'Entrar'}</Text>
          )}
        </PressableScale>

        {!isSignUp && (
          <Pressable onPress={forgot}>
            <Text style={styles.link}>Esqueci minha senha</Text>
          </Pressable>
        )}
        <Pressable onPress={switchMode}>
          <Text style={styles.link}>
            {isSignUp ? 'Já tenho conta: entrar' : 'Não tem conta? Criar agora'}
          </Text>
        </Pressable>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, side ? styles.containerSide : styles.containerCompact]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {side ? (
        <>
          {panel}
          {form}
        </>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollCompact} keyboardShouldPersistTaps="handled">
          {panel}
          {form}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

/** Alturas das barras decorativas do painel (chuva medida, como no símbolo). */
const RAIN = [28, 52, 36, 80, 60, 112, 72, 140, 96];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24 },
  containerSide: { flexDirection: 'row', justifyContent: 'flex-start', alignItems: 'stretch', padding: 0 },
  panel: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 48,
    justifyContent: 'space-between',
    gap: 32,
    overflow: 'hidden',
  },
  panelBody: { gap: 16, maxWidth: 520 },
  tagline: { color: colors.text, fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -0.8 },
  panelText: { color: colors.textMuted, fontSize: 17, lineHeight: 25 },
  rain: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, height: 140 },
  drop: { width: 14, borderRadius: 7, backgroundColor: colors.rain },
  dropPeak: { backgroundColor: colors.highlight },
  box: { width: '100%', maxWidth: 400, alignSelf: 'center', gap: 12 },
  boxSide: { flex: 1, maxWidth: 520, alignSelf: 'center', paddingHorizontal: 48 },
  brand: { alignItems: 'center', marginBottom: 4 },
  formTitle: { color: colors.text, fontSize: 28, fontWeight: '700' },
  subtitle: { color: colors.textMuted, textAlign: 'center', marginBottom: 12 },
  subtitleSide: { textAlign: 'left' },
  containerCompact: { justifyContent: 'flex-start', padding: 0 },
  scrollCompact: { flexGrow: 1 },
  panelTop: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', padding: 24, paddingTop: 32, gap: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  taglineCompact: { fontSize: 28, lineHeight: 32, letterSpacing: -0.5 },
  panelTextCompact: { fontSize: 15, lineHeight: 22 },
  rainCompact: { height: 56, gap: 8 },
  dropCompact: { width: 10, borderRadius: 5 },
  boxCompact: { padding: 24, paddingTop: 28 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: colors.text,
    fontSize: 16,
  },
  button: { backgroundColor: colors.rain, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  buttonPressed: { opacity: 0.7 },
  buttonText: { color: colors.onPrimary, fontWeight: '700', fontSize: 16 },
  link: { color: colors.rain, textAlign: 'center', paddingVertical: 6 },
  error: { color: colors.error },
  info: { color: colors.textMuted },
});
