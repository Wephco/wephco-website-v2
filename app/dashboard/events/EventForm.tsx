'use client';

import { useState, useRef } from 'react';
import { numberOnlyProps } from '@/lib/numericInput';
import { getFriendlyErrorMessage } from '@/lib/errorMessages';
import { useRouter } from 'next/navigation';
import { createEvent, updateEvent } from '@/actions/events';
import { EventItem } from '@/app/(root)/events/_components/EventCard';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Upload, ImageIcon, Plus, Trash2, User } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { uploadFile } from '@/lib/helperFunctions';
import { parseNotificationEmails } from '@/lib/notificationEmails';
import {
  DEFAULT_EVENT_TIMEZONE,
  EVENT_TIMEZONES,
  formatZonedDate,
  formatZonedTime,
  isoToZonedInputs,
  parseLegacyEventTime,
  zonedDateTimeToIso,
} from '@/lib/eventTime';

const AVAILABILITY_TEXT_MAX = 60;

interface EventFormProps {
  event?: EventItem;
  mode: 'create' | 'edit';
  /** Saved notification address(es) for the event being edited */
  notificationEmail?: string;
}

interface HostInput {
  name: string;
  role: string;
  imageFile: File | null;
  imagePreview: string;
  existingUrl?: string;
}

export default function EventForm({
  event,
  mode,
  notificationEmail = '',
}: EventFormProps) {
  const router = useRouter();
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Date, time and timezone the event is held in. Events saved before these
  // were structured only have free text, which is read on a best-effort basis
  // so the admin can confirm it rather than retype it.
  const initialTimezone = event?.timezone || '';
  const initialWhen =
    (event?.startsAt &&
      initialTimezone && {
        ...isoToZonedInputs(event.startsAt, initialTimezone),
        timezone: initialTimezone,
      }) ||
    (event ? parseLegacyEventTime(event.date, event.time) : null);
  const needsTimeConfirmation = mode === 'edit' && !event?.startsAt;

  // Basic Fields
  const [formState, setFormState] = useState({
    title: event?.title || '',
    description: event?.description || '',
    longDescription: event?.longDescription || '',
    date: initialWhen?.date || '',
    time: initialWhen?.time || '',
    timezone: initialWhen?.timezone || DEFAULT_EVENT_TIMEZONE,
    location: event?.location || '',
    scope: event?.scope || 'Local',
    format: event?.format || 'Physical',
    seatsRemaining: event?.seatsRemaining?.toString() || '',
    availabilityText: event?.availabilityText || '',
    notificationEmail,
    hideSeatCount: event?.hideSeatCount || false,
    isPast: event?.isPast || false,
    hasGallery: event?.hasGallery || false,
  });

  // Cover Image
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>(event?.image || '');

  // Highlights State
  const [highlights, setHighlights] = useState<string[]>(
    event?.highlights || []
  );
  const [newHighlight, setNewHighlight] = useState('');

  // Agenda State
  const [agenda, setAgenda] = useState<
    { time: string; title: string; description?: string }[]
  >(event?.agenda || []);
  const [newAgenda, setNewAgenda] = useState({
    time: '',
    title: '',
    description: '',
  });

  // Hosts State
  const [hosts, setHosts] = useState<HostInput[]>(
    event?.hosts?.map((h) => ({
      name: h.name,
      role: h.role,
      imageFile: null,
      imagePreview: h.image,
      existingUrl: h.image,
    })) || []
  );
  const [newHost, setNewHost] = useState({
    name: '',
    role: '',
    imageFile: null as File | null,
    imagePreview: '',
  });
  const hostImageInputRef = useRef<HTMLInputElement>(null);

  // Gallery Images State
  const [existingGallery, setExistingGallery] = useState<string[]>(
    event?.galleryImages || []
  );
  const [newGalleryFiles, setNewGalleryFiles] = useState<
    { file: File; preview: string }[]
  >([]);

  // Keep an event's saved timezone selectable even if it is not in the list
  const timezoneOptions = EVENT_TIMEZONES.some(
    (zone) => zone.value === formState.timezone
  )
    ? EVENT_TIMEZONES
    : [
        ...EVENT_TIMEZONES,
        { value: formState.timezone, label: formState.timezone },
      ];

  const handleChange = (field: string, value: any) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  // Cover Image Change Handlers
  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCoverPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Highlights Handlers
  const addHighlight = () => {
    if (newHighlight.trim()) {
      setHighlights((prev) => [...prev, newHighlight.trim()]);
      setNewHighlight('');
    }
  };

  const removeHighlight = (index: number) => {
    setHighlights((prev) => prev.filter((_, i) => i !== index));
  };

  // Agenda Handlers
  const addAgendaItem = () => {
    if (newAgenda.time.trim() && newAgenda.title.trim()) {
      setAgenda((prev) => [...prev, { ...newAgenda }]);
      setNewAgenda({ time: '', title: '', description: '' });
    }
  };

  const removeAgendaItem = (index: number) => {
    setAgenda((prev) => prev.filter((_, i) => i !== index));
  };

  // Hosts Handlers
  const handleHostImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewHost((prev) => ({ ...prev, imageFile: file }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewHost((prev) => ({
          ...prev,
          imagePreview: reader.result as string,
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const addHost = () => {
    if (
      newHost.name.trim() &&
      newHost.role.trim() &&
      (newHost.imagePreview || newHost.imageFile)
    ) {
      setHosts((prev) => [
        ...prev,
        {
          name: newHost.name.trim(),
          role: newHost.role.trim(),
          imageFile: newHost.imageFile,
          imagePreview: newHost.imagePreview,
        },
      ]);
      setNewHost({ name: '', role: '', imageFile: null, imagePreview: '' });
      if (hostImageInputRef.current) hostImageInputRef.current.value = '';
    } else {
      toast.error(
        'Please fill in all host details, including picking an image.'
      );
    }
  };

  const removeHost = (index: number) => {
    setHosts((prev) => prev.filter((_, i) => i !== index));
  };

  // Gallery Handlers
  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewGalleryFiles((prev) => [
          ...prev,
          { file, preview: reader.result as string },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeExistingGalleryImage = (index: number) => {
    setExistingGallery((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewGalleryImage = (index: number) => {
    setNewGalleryFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverPreview) {
      toast.error('Cover image is required');
      return;
    }

    const startsAt = zonedDateTimeToIso(
      formState.date,
      formState.time,
      formState.timezone
    );
    if (!startsAt) {
      toast.error('Please set a valid date, time and timezone');
      return;
    }

    const notificationEmails = parseNotificationEmails(
      formState.notificationEmail
    );
    if (notificationEmails.invalid.length > 0) {
      toast.error(
        `Notification email is not valid: ${notificationEmails.invalid.join(', ')}`
      );
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(
      `${mode === 'create' ? 'Creating' : 'Updating'} event...`
    );

    try {
      // 1. Upload Cover Image if changed
      let finalCoverUrl = event?.image || '';
      if (coverFile) {
        finalCoverUrl = await uploadFile(coverFile, 'events');
      }

      // 2. Upload Host Images if new
      const uploadedHosts = await Promise.all(
        hosts.map(async (h) => {
          let imageUrl = h.existingUrl || '';
          if (h.imageFile) {
            imageUrl = await uploadFile(h.imageFile, 'events/hosts');
          }
          return {
            name: h.name,
            role: h.role,
            image: imageUrl,
          };
        })
      );

      // 3. Upload Gallery Images
      const newGalleryUrls = await Promise.all(
        newGalleryFiles.map((gf) => uploadFile(gf.file, 'events/gallery'))
      );
      const finalGalleryImages = [...existingGallery, ...newGalleryUrls];

      const payload: EventItem = {
        title: formState.title,
        description: formState.description,
        longDescription: formState.longDescription || undefined,
        // The text versions are kept for anything that still reads them
        date: formatZonedDate(startsAt, formState.timezone) || formState.date,
        time: formatZonedTime(startsAt, formState.timezone) || formState.time,
        startsAt,
        timezone: formState.timezone,
        location: formState.location,
        image: finalCoverUrl,
        scope: formState.scope as 'Local' | 'International',
        format: formState.format as 'Physical' | 'Virtual',
        seatsRemaining: formState.seatsRemaining
          ? Number(formState.seatsRemaining)
          : undefined,
        availabilityText: formState.availabilityText.trim(),
        notificationEmail: notificationEmails.valid.join(', '),
        hideSeatCount: formState.hideSeatCount,
        isPast: formState.isPast,
        hasGallery: formState.hasGallery,
        highlights: highlights.length > 0 ? highlights : undefined,
        agenda: agenda.length > 0 ? agenda : undefined,
        hosts: uploadedHosts.length > 0 ? uploadedHosts : undefined,
        galleryImages:
          finalGalleryImages.length > 0 ? finalGalleryImages : undefined,
      };

      if (mode === 'edit' && event?.id) {
        await updateEvent(event.id, payload);
        toast.success('Event updated successfully', { id: toastId });
      } else {
        await createEvent(payload);
        toast.success('Event created successfully', { id: toastId });
      }

      router.push('/dashboard/events');
      router.refresh();
    } catch (error: any) {
      console.error(error);
      toast.error(getFriendlyErrorMessage(error, 'We couldn’t save the event. Please try again.'), {
        id: toastId,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/events">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800">
          {mode === 'create' ? 'Add New Event' : 'Edit Event'}
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Left Column: Core Fields */}
          <div className="space-y-6">
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <Label
                    htmlFor="title"
                    className="text-slate-700 font-semibold">
                    Event Title *
                  </Label>
                  <Input
                    id="title"
                    value={formState.title}
                    onChange={(e) => handleChange('title', e.target.value)}
                    placeholder="e.g. VIP Investment Summit"
                    className='text-black'
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label
                    htmlFor="description"
                    className="text-slate-700 font-semibold">
                    Short Description *
                  </Label>
                  <Textarea
                    id="description"
                    value={formState.description}
                    onChange={(e) =>
                      handleChange('description', e.target.value)
                    }
                    placeholder="Brief summary shown on lists..."
                    className='text-black'
                    rows={2}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label
                    htmlFor="longDescription"
                    className="text-slate-700 font-semibold">
                    Long Description
                  </Label>
                  <Textarea
                    id="longDescription"
                    value={formState.longDescription}
                    onChange={(e) =>
                      handleChange('longDescription', e.target.value)
                    }
                    placeholder="Detailed page information about the event..."
                    className='text-black'
                    rows={5}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Logistics & Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label
                      htmlFor="date"
                      className="text-slate-700 font-semibold">
                      Date *
                    </Label>
                    <div className="relative">
                      <Input
                        id="date"
                        type="date"
                        value={formState.date}
                        onChange={(e) => handleChange('date', e.target.value)}
                        className='text-black'
                        required
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label
                      htmlFor="time"
                      className="text-slate-700 font-semibold">
                      Start Time *
                    </Label>
                    <Input
                      id="time"
                      type="time"
                      value={formState.time}
                      onChange={(e) => handleChange('time', e.target.value)}
                      className='text-black'
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label className="text-slate-700 font-semibold">
                    Timezone *
                  </Label>
                  <Select
                    value={formState.timezone}
                    onValueChange={(v) => handleChange('timezone', v)}>
                    <SelectTrigger className='text-black w-full'>
                      <SelectValue className='text-black' />
                    </SelectTrigger>
                    <SelectContent>
                      {timezoneOptions.map((zone) => (
                        <SelectItem key={zone.value} value={zone.value}>
                          {zone.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500">
                    Enter the date and time as they are where the event is
                    held. Visitors also see it converted to their own time.
                  </p>
                  {needsTimeConfirmation && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-2">
                      This event was saved as &ldquo;{event?.date}
                      {event?.time ? `, ${event.time}` : ''}&rdquo;. Please
                      check the date, time and timezone above before saving.
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label
                    htmlFor="location"
                    className="text-slate-700 font-semibold">
                    Location *
                  </Label>
                  <Input
                    id="location"
                    value={formState.location}
                    onChange={(e) => handleChange('location', e.target.value)}
                    placeholder="e.g. Eko Hotels & Suites, Lagos"
                    className='text-black'
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label className="text-slate-700 font-semibold">
                      Scope
                    </Label>
                    <Select
                      value={formState.scope}
                      onValueChange={(v) => handleChange('scope', v)}
                      >
                      <SelectTrigger className='text-black w-full'>
                        <SelectValue className='text-black' />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Scope</SelectLabel>
                          <SelectItem value="Local">Local</SelectItem>
                          <SelectItem value="International">
                            International
                          </SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label className="text-slate-700 font-semibold">
                      Format
                    </Label>
                    <Select
                      value={formState.format}
                      onValueChange={(v) => handleChange('format', v)}>
                      <SelectTrigger className='text-black w-full'>
                        <SelectValue className='text-black' />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Physical">Physical</SelectItem>
                        <SelectItem value="Virtual">Virtual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 items-center">
                  <div className="grid gap-2 col-span-1">
                    <Label
                      htmlFor="seatsRemaining"
                      className="text-slate-700 font-semibold">
                      Seats Remaining
                    </Label>
                    <Input
                      id="seatsRemaining"
                      type="number"
                      {...numberOnlyProps()}
                      value={formState.seatsRemaining}
                      className='text-black'
                      onChange={(e) =>
                        handleChange('seatsRemaining', e.target.value)
                      }
                      placeholder="e.g. 50"
                    />
                  </div>

                  <div className="flex items-center gap-2 mt-6">
                    <input
                      type="checkbox"
                      id="isPast"
                      checked={formState.isPast}
                      onChange={(e) => handleChange('isPast', e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-[#cfb53b] focus:ring-[#cfb53b] cursor-pointer"
                    />
                    <Label
                      htmlFor="isPast"
                      className="cursor-pointer text-slate-700 font-semibold">
                      Past Event
                    </Label>
                  </div>
                  {/* Events also move to "past" by themselves once their day has ended */}

                  <div className="flex items-center gap-2 mt-6">
                    <input
                      type="checkbox"
                      id="hasGallery"
                      checked={formState.hasGallery}
                      onChange={(e) =>
                        handleChange('hasGallery', e.target.checked)
                      }
                      className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                    />
                    <Label
                      htmlFor="hasGallery"
                      className="cursor-pointer text-slate-700 font-semibold">
                      Has Gallery
                    </Label>
                  </div>
                </div>

                <div className="grid gap-2 pt-4 border-t">
                  <Label
                    htmlFor="notificationEmail"
                    className="text-slate-700 font-semibold">
                    Notification Email
                  </Label>
                  <Input
                    id="notificationEmail"
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    value={formState.notificationEmail}
                    className='text-black'
                    onChange={(e) =>
                      handleChange('notificationEmail', e.target.value)
                    }
                    placeholder="e.g. events@wephco.com"
                  />
                  <p className="text-xs text-slate-500">
                    Optional. An email is sent to this address each time
                    someone reserves a seat for this event. Separate several
                    addresses with commas. It is not shown on the website.
                  </p>
                </div>

                <div className="grid gap-2 pt-4 border-t">
                  <Label
                    htmlFor="availabilityText"
                    className="text-slate-700 font-semibold">
                    Availability Message
                  </Label>
                  <Input
                    id="availabilityText"
                    value={formState.availabilityText}
                    maxLength={AVAILABILITY_TEXT_MAX}
                    className='text-black'
                    onChange={(e) =>
                      handleChange('availabilityText', e.target.value)
                    }
                    placeholder="e.g. Limited VIP seating"
                  />
                  <p className="text-xs text-slate-500">
                    Optional. Shown in the Availability box on the event page.
                    Leave empty to show the seats-left count on its own. Once
                    seats run out the box always reads &ldquo;Fully
                    Reserved&rdquo;.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="hideSeatCount"
                      checked={formState.hideSeatCount}
                      onChange={(e) =>
                        handleChange('hideSeatCount', e.target.checked)
                      }
                      className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
                    />
                    <Label
                      htmlFor="hideSeatCount"
                      className="cursor-pointer text-slate-700 font-semibold">
                      Hide the seats-left number
                    </Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Highlights */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Event Highlights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    className='text-black'
                    placeholder="Add a key highlight of the event"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addHighlight();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    onClick={addHighlight}
                    className="bg-[#cfb53b] hover:bg-[#b89e2f] text-white">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {highlights.length > 0 && (
                  <ul className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {highlights.map((h, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between p-2 bg-slate-50 border rounded-lg text-sm text-slate-850">
                        <span>{h}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeHighlight(idx)}
                          className="h-8 w-8 text-destructive hover:text-destructive/80">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Assets & Substructures */}
          <div className="space-y-6">
            {/* Cover Image */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Event Cover Image
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-[#cfb53b] transition-colors"
                  onClick={() => coverInputRef.current?.click()}>
                  {coverPreview ? (
                    <div className="relative w-full h-48 rounded-lg overflow-hidden group">
                      <Image
                        src={coverPreview}
                        alt="Cover Preview"
                        fill
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <span className="text-white text-sm font-medium">
                          Click to replace
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <ImageIcon className="h-10 w-10" />
                      <p className="text-sm">Click to upload cover image *</p>
                      <p className="text-xs">PNG, JPG up to 10MB</p>
                    </div>
                  )}
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleCoverChange}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Agenda */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Event Agenda
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 p-3 bg-slate-50 border rounded-lg">
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Time (e.g. 09:00 - 10:00)"
                      value={newAgenda.time}
                      className='text-black'
                      onChange={(e) =>
                        setNewAgenda((prev) => ({
                          ...prev,
                          time: e.target.value,
                        }))
                      }
                    />
                    <Input
                      placeholder="Title (e.g. Registration)"
                      value={newAgenda.title}
                      className='text-black'
                      onChange={(e) =>
                        setNewAgenda((prev) => ({
                          ...prev,
                          title: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <Input
                    placeholder="Short Description (optional)"
                    value={newAgenda.description}
                    className='text-black'
                    onChange={(e) =>
                      setNewAgenda((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                  />
                  <Button
                    type="button"
                    onClick={addAgendaItem}
                    className="w-full bg-[#cfb53b] hover:bg-[#b89e2f] text-white">
                    Add Agenda Item
                  </Button>
                </div>

                {agenda.length > 0 && (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {agenda.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-start p-3 bg-white border rounded-lg text-xs gap-3">
                        <div className="flex-1 space-y-1">
                          <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <span className="text-[#cfb53b] font-medium">
                              {item.time}
                            </span>
                            <span>-</span>
                            <span>{item.title}</span>
                          </div>
                          {item.description && (
                            <p className="text-slate-500">{item.description}</p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeAgendaItem(idx)}
                          className="h-8 w-8 text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Hosts */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Event Hosts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 p-3 bg-slate-50 border rounded-lg">
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Name"
                      value={newHost.name}
                      className='text-black'
                      onChange={(e) =>
                        setNewHost((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                    />
                    <Input
                      placeholder="Role/Title"
                      value={newHost.role}
                      className='text-black'
                      onChange={(e) =>
                        setNewHost((prev) => ({
                          ...prev,
                          role: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center gap-4">
                    <div
                      className="border-2 border-dashed rounded-lg p-3 text-center cursor-pointer hover:border-[#cfb53b] transition-colors flex-1"
                      onClick={() => hostImageInputRef.current?.click()}>
                      {newHost.imagePreview ? (
                        <div className="relative h-12 w-full max-w-30 mx-auto rounded overflow-hidden">
                          <Image
                            src={newHost.imagePreview}
                            alt="Host Preview"
                            fill
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 text-slate-500 text-xs">
                          <User className="h-4 w-4" />
                          <span>Select Host Image</span>
                        </div>
                      )}
                      <input
                        ref={hostImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleHostImageChange}
                      />
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={addHost}
                    className="w-full bg-[#cfb53b] hover:bg-[#b89e2f] text-white">
                    Add Host
                  </Button>
                </div>

                {hosts.length > 0 && (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {hosts.map((host, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center p-2 bg-white border rounded-lg text-xs gap-3">
                        <div className="flex items-center gap-3">
                          {host.imagePreview && (
                            <div className="relative h-10 w-10 rounded-full overflow-hidden shrink-0 border">
                              <Image
                                src={host.imagePreview}
                                alt={host.name}
                                fill
                                className="object-cover"
                              />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-slate-800">
                              {host.name}
                            </p>
                            <p className="text-slate-500">{host.role}</p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeHost(idx)}
                          className="h-8 w-8 text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Gallery Images (Specially for admin to upload photos of past events) */}
            <Card className="bg-white">
              <CardHeader>
                <CardTitle className="text-slate-800 font-bold text-lg">
                  Event Gallery Images
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div
                  className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-[#cfb53b] transition-colors"
                  onClick={() => galleryInputRef.current?.click()}>
                  <div className="flex flex-col items-center gap-2 text-slate-500">
                    <ImageIcon className="h-10 w-10" />
                    <p className="text-sm">Click to upload gallery images</p>
                    <p className="text-xs">Multiple files allowed</p>
                  </div>
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleGalleryChange}
                  />
                </div>

                {(existingGallery.length > 0 || newGalleryFiles.length > 0) && (
                  <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto p-1 border rounded-lg">
                    {existingGallery.map((url, idx) => (
                      <div
                        key={`existing-${idx}`}
                        className="relative aspect-square rounded overflow-hidden group">
                        <Image
                          src={url}
                          alt="Gallery image"
                          fill
                          className="object-cover"
                          sizes="100px"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeExistingGalleryImage(idx)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                    {newGalleryFiles.map((gf, idx) => (
                      <div
                        key={`new-${idx}`}
                        className="relative aspect-square rounded overflow-hidden group border-2 border-[#cfb53b]">
                        <Image
                          src={gf.preview}
                          alt="New gallery image"
                          fill
                          className="object-cover"
                          sizes="100px"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeNewGalleryImage(idx)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex justify-end gap-4">
          <Link href="/dashboard/events">
            <Button variant="ghost" type="button" disabled={isSubmitting}>
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            className="bg-[#cfb53b] hover:bg-[#b89e2f] text-white px-8"
            disabled={isSubmitting}>
            <Upload className="mr-2 h-4 w-4" />
            {isSubmitting
              ? mode === 'create'
                ? 'Creating...'
                : 'Saving...'
              : mode === 'create'
                ? 'Create Event'
                : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
