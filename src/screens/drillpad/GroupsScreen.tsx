// Study groups: the list, and one group's board, shared subjects and messages.
import React, { useCallback, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ScreenShell, { ui } from '../../components/ScreenShell';
import { DrillSubject, getSubjects, importSharedSubject } from '../../../config/client';
import {
  createGroup, errorText, getGroup, getGroups, GroupDetail, joinGroup, leaveGroup, postToGroup, reportPost, shareToGroup,
} from '../../services/learning';

export default function GroupsScreen() {
  const navigation = useNavigation<any>();
  const [groups, setGroups] = useState<{ _id: string; name: string; members: number }[]>([]);
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [mine, setMine] = useState<DrillSubject[] | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [text, setText] = useState('');

  const run = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch (err) {
      Alert.alert('That did not work', errorText(err));
    }
  };
  const loadList = () => run(async () => setGroups(await getGroups()));
  const open = (id: string) => run(async () => { setMine(null); setGroup(await getGroup(id)); });
  useFocusEffect(useCallback(() => { loadList(); }, []));

  const button = (label: string, onPress: () => void) => (
    <TouchableOpacity style={ui.button} onPress={onPress}><Text style={ui.buttonText}>{label}</Text></TouchableOpacity>
  );

  if (!group) {
    return (
      <ScreenShell title="Study groups">
        {groups.map((g) => (
          <TouchableOpacity key={g._id} style={ui.card} onPress={() => open(g._id)}>
            <Text style={ui.name}>{g.name}</Text>
            <Text style={ui.meta}>{g.members} member{g.members === 1 ? '' : 's'}</Text>
          </TouchableOpacity>
        ))}
        <Text style={ui.heading}>START A GROUP</Text>
        <TextInput style={ui.input} value={name} onChangeText={setName} placeholder="Group name" placeholderTextColor="#94A3B8" maxLength={60} />
        {button('Create group', () => run(async () => { const g = await createGroup(name); setName(''); await loadList(); await open(g._id); }))}
        <Text style={ui.heading}>JOIN A GROUP</Text>
        <TextInput style={ui.input} value={code} onChangeText={setCode} placeholder="Group code" placeholderTextColor="#94A3B8" autoCapitalize="characters" />
        {button('Join', () => run(async () => { const g = await joinGroup(code); setCode(''); await loadList(); await open(g._id); }))}
        <Text style={ui.meta}>Members see your first name, your weekly score and your messages.</Text>
      </ScreenShell>
    );
  }

  const add = (code: string) => run(async () => {
    const copy = await importSharedSubject(code);
    navigation.navigate('DrillSubject', { subjectId: copy.subjectId, subjectName: copy.name });
  });

  return (
    <ScreenShell title={group.name}>
      <TouchableOpacity onPress={() => { setGroup(null); loadList(); }}><Text style={ui.link}>All groups</Text></TouchableOpacity>
      <Text style={ui.meta} selectable>Invite code: {group.code}</Text>

      <Text style={ui.heading}>THIS WEEK — CORRECT ANSWERS</Text>
      {group.board.map((m, i) => (
        <View key={i} style={ui.card}>
          <Text style={ui.body}>{i + 1}. {m.name}{m.you ? ' (you)' : ''} — {m.correct}</Text>
        </View>
      ))}

      <Text style={ui.heading}>SHARED SUBJECTS</Text>
      {group.subjects.map((s) => (
        <TouchableOpacity key={s.code} style={ui.card} disabled={s.mine} onPress={() => add(s.code)}>
          <Text style={ui.name}>{s.name}</Text>
          <Text style={ui.meta}>{s.mine ? 'Shared by you' : 'Tap to copy the questions'}</Text>
        </TouchableOpacity>
      ))}
      {mine
        ? mine.map((s) => (
            <TouchableOpacity key={s._id} style={ui.card} onPress={() => run(async () => { setGroup(await shareToGroup(group._id, s._id)); setMine(null); })}>
              <Text style={ui.body}>Share "{s.name}"</Text>
            </TouchableOpacity>
          ))
        : button('Share one of my subjects', () => run(async () => setMine(await getSubjects())))}

      <Text style={ui.heading}>DISCUSSION</Text>
      {group.posts.map((p) => (
        <View key={p._id} style={ui.card}>
          <Text style={ui.meta}>{p.mine ? 'You' : p.name}</Text>
          <Text style={ui.body}>{p.text}</Text>
          {!p.mine && (
            <TouchableOpacity onPress={() => Alert.alert('Report this message?', 'It will be hidden from you.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Report', onPress: () => { run(async () => setGroup(await reportPost(group._id, p._id, false))); } },
              { text: 'Report and block', style: 'destructive', onPress: () => { run(async () => setGroup(await reportPost(group._id, p._id, true))); } },
            ])}>
              <Text style={ui.meta}>Report</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
      <TextInput style={ui.input} value={text} onChangeText={setText} placeholder="Ask or explain something" placeholderTextColor="#94A3B8" maxLength={500} multiline />
      {button('Post', () => run(async () => { setGroup(await postToGroup(group._id, text)); setText(''); }))}
      <TouchableOpacity onPress={() => Alert.alert('Leave group?', 'Your messages and shared subjects are removed from it.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => { run(async () => { await leaveGroup(group._id); setGroup(null); await loadList(); }); } },
      ])}>
        <Text style={ui.meta}>Leave group</Text>
      </TouchableOpacity>
    </ScreenShell>
  );
}
