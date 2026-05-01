import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

declare const require: (moduleName: string) => unknown;

type Todo = {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
};

type Filter = 'all' | 'active' | 'done';
type Priority = 'low' | 'medium' | 'high';

const initialTodos: Todo[] = [
  {
    id: '1',
    title: 'Definire la prima schermata',
    done: true,
    priority: 'medium',
  },
  {
    id: '2',
    title: 'Aggiungere un nuovo todo',
    done: false,
    priority: 'high',
  },
  {
    id: '3',
    title: 'Provare l’app con Expo Go',
    done: false,
    priority: 'low',
  },
];

const storageKey = 'maydo.todos.v1';

const filters: { label: string; value: Filter }[] = [
  { label: 'Tutti', value: 'all' },
  { label: 'Attivi', value: 'active' },
  { label: 'Done', value: 'done' },
];

const nextPriority: Record<Priority, Priority> = {
  low: 'medium',
  medium: 'high',
  high: 'low',
};

type SpeechRecognitionEventName = 'start' | 'end' | 'result' | 'error';

type SpeechRecognitionSubscription = {
  remove: () => void;
};

type SpeechRecognitionModule = {
  addListener: (
    eventName: SpeechRecognitionEventName,
    listener: (event: {
      error?: string;
      isFinal?: boolean;
      message?: string;
      results?: { transcript?: string }[];
    }) => void
  ) => SpeechRecognitionSubscription;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  start: (options: {
    addsPunctuation?: boolean;
    continuous?: boolean;
    interimResults?: boolean;
    lang: string;
  }) => void;
  stop: () => void;
};

const speechRecognitionModule = (() => {
  try {
    return (
      require('expo-speech-recognition') as {
        ExpoSpeechRecognitionModule: SpeechRecognitionModule;
      }
    ).ExpoSpeechRecognitionModule;
  } catch {
    return null;
  }
})();

const normalizeTodos = (todos: Todo[]) =>
  todos.map((todo) => ({
    ...todo,
    priority: todo.priority ?? 'medium',
  }));

type TodoRowProps = {
  editingId: string | null;
  editingPriority: Priority;
  editingTitle: string;
  item: Todo;
  onCancelEditing: () => void;
  onCycleEditingPriority: () => void;
  onEditingTitleChange: (title: string) => void;
  onRemove: (id: string) => void;
  onSaveEditing: () => void;
  onStartEditing: (todo: Todo) => void;
  onToggle: (id: string) => void;
};

function TodoRow({
  editingId,
  editingPriority,
  editingTitle,
  item,
  onCancelEditing,
  onCycleEditingPriority,
  onEditingTitleChange,
  onRemove,
  onSaveEditing,
  onStartEditing,
  onToggle,
}: TodoRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isEditing = editingId === item.id;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) =>
        !isEditing &&
        gestureState.dx < -12 &&
        Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(Math.max(-112, Math.min(0, gestureState.dx)));
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -82) {
          Animated.timing(translateX, {
            duration: 140,
            toValue: -140,
            useNativeDriver: true,
          }).start(() => onRemove(item.id));
          return;
        }

        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
      }),
    [isEditing, item.id, onRemove, translateX]
  );

  return (
    <View style={styles.swipeShell}>
      {!isEditing ? (
        <View style={styles.swipeAction}>
          <Text style={styles.swipeActionText}>DEL</Text>
        </View>
      ) : null}

      <Animated.View
        style={{ transform: [{ translateX }] }}
        {...panResponder.panHandlers}
      >
        <View style={[styles.todoRow, isEditing && styles.todoRowEditing]}>
          <View
            style={[
              styles.priorityRail,
              styles[`${item.priority}PriorityRail`],
            ]}
          />
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
            onPress={() => onToggle(item.id)}
            style={[styles.checkbox, item.done && styles.checkboxDone]}
          >
            {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
          </Pressable>

          {isEditing ? (
            <View style={styles.editPanel}>
              <TextInput
                autoFocus
                value={editingTitle}
                onChangeText={onEditingTitleChange}
                onSubmitEditing={onSaveEditing}
                placeholder="Modifica task"
                placeholderTextColor="#7c7aa7"
                returnKeyType="done"
                style={styles.editInput}
              />
              <Pressable
                onPress={onCycleEditingPriority}
                style={[
                  styles.priorityInlineButton,
                  styles[`${editingPriority}PriorityChip`],
                ]}
              >
                <Text style={styles.priorityInlineText}>
                  {editingPriority}
                </Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => onToggle(item.id)}
              onLongPress={() => onStartEditing(item)}
              style={styles.todoTextButton}
            >
              <Text
                style={[
                  styles.priorityLabel,
                  styles[`${item.priority}PriorityLabel`],
                ]}
              >
                {item.priority}
              </Text>
              <Text style={[styles.todoText, item.done && styles.todoDone]}>
                {item.title}
              </Text>
            </Pressable>
          )}

          {isEditing ? (
            <View style={styles.editActions}>
              <Pressable
                accessibilityRole="button"
                onPress={onSaveEditing}
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && styles.saveButtonPressed,
                ]}
              >
                <Text style={styles.saveButtonText}>OK</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onCancelEditing}
                style={({ pressed }) => [
                  styles.cancelButton,
                  pressed && styles.cancelButtonPressed,
                ]}
              >
                <Text style={styles.cancelButtonText}>X</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

export default function App() {
  const insets = useSafeAreaInsets();
  const draftInputRef = useRef<TextInput>(null);
  const dictationBaseDraftRef = useRef('');
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [draft, setDraft] = useState('');
  const [dictationMessage, setDictationMessage] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingPriority, setEditingPriority] =
    useState<Priority>('medium');
  const [filter, setFilter] = useState<Filter>('all');
  const [isDictating, setIsDictating] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () =>
      setIsKeyboardVisible(true)
    );
    const hideSubscription = Keyboard.addListener(hideEvent, () =>
      setIsKeyboardVisible(false)
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!speechRecognitionModule) {
      return;
    }

    const mergeDictationResult = (transcript: string) => {
      const cleanTranscript = transcript.trim();
      const baseDraft = dictationBaseDraftRef.current.trim();

      setDraft(
        [baseDraft, cleanTranscript].filter(Boolean).join(' ').trimStart()
      );
    };

    const subscriptions = [
      speechRecognitionModule.addListener('start', () => {
        setIsDictating(true);
        setDictationMessage('Sto ascoltando...');
      }),
      speechRecognitionModule.addListener('end', () => {
        setIsDictating(false);
        setDictationMessage('');
      }),
      speechRecognitionModule.addListener('result', (event) => {
        const transcript = event.results?.[0]?.transcript;

        if (transcript) {
          mergeDictationResult(transcript);
        }
      }),
      speechRecognitionModule.addListener('error', (event) => {
        setIsDictating(false);
        setDictationMessage(
          event.message || 'Dettatura non disponibile su questo device.'
        );
      }),
    ];

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
    };
  }, []);

  useEffect(() => {
    const loadTodos = async () => {
      try {
        const storedTodos = await AsyncStorage.getItem(storageKey);

        if (storedTodos) {
          setTodos(normalizeTodos(JSON.parse(storedTodos) as Todo[]));
        }
      } catch {
        setTodos(initialTodos);
      } finally {
        setIsReady(true);
      }
    };

    void loadTodos();
  }, []);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    void AsyncStorage.setItem(storageKey, JSON.stringify(todos));
  }, [isReady, todos]);

  const completedCount = useMemo(
    () => todos.filter((todo) => todo.done).length,
    [todos]
  );

  const filteredTodos = useMemo(() => {
    if (filter === 'active') {
      return todos.filter((todo) => !todo.done);
    }

    if (filter === 'done') {
      return todos.filter((todo) => todo.done);
    }

    return todos;
  }, [filter, todos]);

  const addTodo = () => {
    const title = draft.trim();

    if (!title) {
      return;
    }

    setTodos((currentTodos) => [
      {
        id: String(Date.now()),
        title,
        done: false,
        priority: 'medium',
      },
      ...currentTodos,
    ]);
    setDraft('');
    setDictationMessage('');
  };

  const toggleTodo = (id: string) => {
    if (editingId === id) {
      return;
    }

    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, done: !todo.done } : todo
      )
    );
  };

  const removeTodo = (id: string) => {
    if (editingId === id) {
      setEditingId(null);
      setEditingTitle('');
    }

    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
  };

  const startEditing = (todo: Todo) => {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
    setEditingPriority(todo.priority);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingTitle('');
    setEditingPriority('medium');
  };

  const saveEditing = () => {
    const title = editingTitle.trim();

    if (!editingId || !title) {
      cancelEditing();
      return;
    }

    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === editingId
          ? { ...todo, title, priority: editingPriority }
          : todo
      )
    );
    cancelEditing();
  };

  const cycleEditingPriority = () => {
    setEditingPriority((priority) => nextPriority[priority]);
  };

  const startDictation = async () => {
    if (!speechRecognitionModule) {
      setDictationMessage(
        'Voce nativa non presente: usa il microfono della tastiera.'
      );
      draftInputRef.current?.focus();
      return;
    }

    if (isDictating) {
      speechRecognitionModule.stop();
      return;
    }

    try {
      Keyboard.dismiss();
      dictationBaseDraftRef.current = draft;
      const permission = await speechRecognitionModule.requestPermissionsAsync();

      if (!permission.granted) {
        setDictationMessage('Permesso microfono non attivo.');
        return;
      }

      speechRecognitionModule.start({
        addsPunctuation: true,
        continuous: false,
        interimResults: true,
        lang: 'it-IT',
      });
    } catch {
      setIsDictating(false);
      setDictationMessage('Dettatura non disponibile su questo device.');
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
        style={styles.container}
      >
        <View style={styles.glowTop} />
        <View style={styles.glowBottom} />

        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Text style={styles.kicker}>TASK SYSTEM</Text>
            <Text style={styles.statusPill}>LIVE</Text>
          </View>
          <Text style={styles.title}>Maydo</Text>
          <View style={styles.progressShell}>
            <View
              style={[
                styles.progressFill,
                { width: `${todos.length ? (completedCount / todos.length) * 100 : 0}%` },
              ]}
            />
          </View>
          <Text style={styles.subtitle}>
            {completedCount}/{todos.length} sync completati
          </Text>
        </View>

        <View style={styles.filterBar}>
          {filters.map((item) => {
            const isSelected = filter === item.value;

            return (
              <Pressable
                accessibilityRole="button"
                key={item.value}
                onPress={() => setFilter(item.value)}
                style={[
                  styles.filterButton,
                  isSelected && styles.filterButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected && styles.filterTextSelected,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={filteredTodos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            isKeyboardVisible && styles.listContentKeyboard,
          ]}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <TodoRow
              editingId={editingId}
              editingPriority={editingPriority}
              editingTitle={editingTitle}
              item={item}
              onCancelEditing={cancelEditing}
              onCycleEditingPriority={cycleEditingPriority}
              onEditingTitleChange={setEditingTitle}
              onRemove={removeTodo}
              onSaveEditing={saveEditing}
              onStartEditing={startEditing}
              onToggle={toggleTodo}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                {isReady ? 'Nessun task' : 'Caricamento'}
              </Text>
              <Text style={styles.emptyText}>
                {isReady
                  ? todos.length
                    ? 'Cambia filtro per vedere altri segnali.'
                    : 'Aggiungi il primo segnale.'
                  : 'Sincronizzo la memoria locale.'}
              </Text>
            </View>
          }
        />

        <View
          style={[
            styles.composer,
            isKeyboardVisible && styles.composerKeyboard,
            {
              paddingBottom: isKeyboardVisible
                ? 10
                : Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={styles.composerInputArea}>
            <TextInput
              ref={draftInputRef}
              multiline
              value={draft}
              onChangeText={setDraft}
              placeholder="Scrivi o detta una task"
              placeholderTextColor="#7c7aa7"
              returnKeyType="default"
              scrollEnabled
              style={styles.input}
            />
            {dictationMessage ? (
              <Text style={styles.dictationHint}>
                {dictationMessage}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={startDictation}
            style={({ pressed }) => [
              styles.dictationButton,
              pressed && styles.dictationButtonPressed,
            ]}
          >
            <Text style={styles.dictationButtonText}>
              {isDictating ? 'STOP' : 'DICTA'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={addTodo}
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.addButtonPressed,
            ]}
          >
            <Text style={styles.addButtonText}>ADD</Text>
          </Pressable>
        </View>

        <StatusBar style="dark" />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#080712',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 28,
  },
  glowTop: {
    backgroundColor: '#00f5ff',
    borderRadius: 140,
    height: 190,
    opacity: 0.12,
    position: 'absolute',
    right: -92,
    top: -70,
    width: 190,
  },
  glowBottom: {
    backgroundColor: '#ff2bd6',
    borderRadius: 150,
    bottom: 44,
    height: 210,
    left: -118,
    opacity: 0.1,
    position: 'absolute',
    width: 210,
  },
  header: {
    borderBottomColor: '#262245',
    borderBottomWidth: 1,
    marginBottom: 22,
    paddingBottom: 22,
  },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  kicker: {
    color: '#00f5ff',
    fontSize: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  statusPill: {
    backgroundColor: '#1d1436',
    borderColor: '#ff2bd6',
    borderRadius: 8,
    borderWidth: 1,
    color: '#ff79e6',
    fontSize: 12,
    fontWeight: '900',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  title: {
    color: '#f8f7ff',
    fontSize: 42,
    fontWeight: '900',
    lineHeight: 48,
    textTransform: 'uppercase',
  },
  progressShell: {
    backgroundColor: '#141226',
    borderColor: '#302b55',
    borderRadius: 8,
    borderWidth: 1,
    height: 10,
    marginTop: 18,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#00f5ff',
    height: '100%',
  },
  subtitle: {
    color: '#a8a3d3',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 10,
    textTransform: 'uppercase',
  },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterButton: {
    alignItems: 'center',
    backgroundColor: '#111022',
    borderColor: '#302b55',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
  },
  filterButtonSelected: {
    backgroundColor: '#1d1436',
    borderColor: '#00f5ff',
  },
  filterText: {
    color: '#7c7aa7',
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  filterTextSelected: {
    color: '#00f5ff',
  },
  composer: {
    alignItems: 'center',
    backgroundColor: '#080712',
    borderTopColor: '#1d1a36',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
  },
  composerKeyboard: {
    alignItems: 'flex-end',
    paddingTop: 8,
  },
  composerInputArea: {
    flex: 1,
    gap: 6,
  },
  input: {
    backgroundColor: '#111022',
    borderColor: '#35305c',
    borderRadius: 8,
    borderWidth: 1,
    color: '#f8f7ff',
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    maxHeight: 104,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  dictationHint: {
    color: '#a8a3d3',
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 2,
  },
  dictationButton: {
    alignItems: 'center',
    backgroundColor: '#1d1436',
    borderColor: '#ff2bd6',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 10,
  },
  dictationButtonPressed: {
    backgroundColor: '#351438',
  },
  dictationButtonText: {
    color: '#ff79e6',
    fontSize: 12,
    fontWeight: '900',
  },
  lowPriorityChip: {
    backgroundColor: '#09251f',
    borderColor: '#36f59a',
  },
  mediumPriorityChip: {
    backgroundColor: '#1b1733',
    borderColor: '#00f5ff',
  },
  highPriorityChip: {
    backgroundColor: '#2d102d',
    borderColor: '#ff2bd6',
  },
  addButton: {
    alignItems: 'center',
    backgroundColor: '#00f5ff',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
  },
  addButtonPressed: {
    backgroundColor: '#78fbff',
  },
  addButtonText: {
    color: '#080712',
    fontSize: 16,
    fontWeight: '900',
  },
  listContent: {
    paddingBottom: 18,
  },
  listContentKeyboard: {
    paddingBottom: 10,
  },
  swipeShell: {
    marginBottom: 10,
  },
  swipeAction: {
    alignItems: 'flex-end',
    backgroundColor: '#2d102d',
    borderColor: '#ff2bd6',
    borderRadius: 8,
    borderWidth: 1,
    bottom: 0,
    justifyContent: 'center',
    paddingRight: 18,
    position: 'absolute',
    right: 0,
    top: 0,
    width: 118,
  },
  swipeActionText: {
    color: '#ff79e6',
    fontSize: 13,
    fontWeight: '900',
  },
  todoRow: {
    alignItems: 'center',
    backgroundColor: '#111022',
    borderColor: '#302b55',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  priorityRail: {
    borderRadius: 4,
    height: 42,
    width: 4,
  },
  lowPriorityRail: {
    backgroundColor: '#36f59a',
  },
  mediumPriorityRail: {
    backgroundColor: '#00f5ff',
  },
  highPriorityRail: {
    backgroundColor: '#ff2bd6',
  },
  todoRowEditing: {
    alignItems: 'stretch',
    borderColor: '#00f5ff',
  },
  checkbox: {
    alignItems: 'center',
    backgroundColor: '#080712',
    borderColor: '#00f5ff',
    borderRadius: 8,
    borderWidth: 2,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  checkboxDone: {
    backgroundColor: '#ff2bd6',
    borderColor: '#ff2bd6',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
  },
  todoTextButton: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
  },
  priorityLabel: {
    fontSize: 11,
    fontWeight: '900',
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  lowPriorityLabel: {
    color: '#36f59a',
  },
  mediumPriorityLabel: {
    color: '#00f5ff',
  },
  highPriorityLabel: {
    color: '#ff79e6',
  },
  todoText: {
    color: '#f8f7ff',
    fontSize: 16,
    fontWeight: '800',
  },
  todoDone: {
    color: '#7c7aa7',
    textDecorationLine: 'line-through',
  },
  editInput: {
    backgroundColor: '#080712',
    borderColor: '#35305c',
    borderRadius: 8,
    borderWidth: 1,
    color: '#f8f7ff',
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    minHeight: 40,
    paddingHorizontal: 10,
  },
  editPanel: {
    flex: 1,
    gap: 8,
  },
  editActions: {
    gap: 6,
    justifyContent: 'center',
  },
  priorityInlineButton: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 30,
    paddingHorizontal: 10,
  },
  priorityInlineText: {
    color: '#f8f7ff',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#00f5ff',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 9,
  },
  saveButtonPressed: {
    backgroundColor: '#78fbff',
  },
  saveButtonText: {
    color: '#080712',
    fontSize: 11,
    fontWeight: '900',
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#1a1025',
    borderColor: '#302b55',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 9,
  },
  cancelButtonPressed: {
    backgroundColor: '#262245',
  },
  cancelButtonText: {
    color: '#a8a3d3',
    fontSize: 11,
    fontWeight: '900',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 44,
  },
  emptyTitle: {
    color: '#f8f7ff',
    fontSize: 18,
    fontWeight: '900',
  },
  emptyText: {
    color: '#a8a3d3',
    fontSize: 15,
    marginTop: 6,
  },
});
